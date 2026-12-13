import { admin, ApiError } from "@/shared/admin";
import { stories } from "../posts";
import { z } from "zod";

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{2,40}$/);
const text = z.string().trim().min(1).max(4000);
const uuid = z.uuid();
export async function checked<T>(
  operation: PromiseLike<{ data: T; error: { code?: string } | null }>,
) {
  const result = await operation;
  if (result.error)
    throw new ApiError(
      result.error.code === "23505"
        ? "Already taken. Choose another name."
        : "Unable to save or load this item.",
      409,
    );
  return result.data;
}
export async function directory(user?: string) {
  const db = admin();
  const [groups, members] = await Promise.all([
    checked(db.from("communities").select("*,members(count)").order("name")),
    user
      ? checked(db.from("members").select("community,role").eq("user_id", user))
      : [],
  ]);
  return (groups ?? []).map((g) => ({
    ...g,
    role: members?.find((m) => m.community === g.slug)?.role ?? null,
  }));
}
async function notify(
  user: string,
  actor: string,
  message: string,
  href: string,
) {
  if (user === actor) return;
  const db = admin();
  const [{ data: block }, { data: pref }] = await Promise.all([
    db
      .from("relationships")
      .select("target")
      .eq("kind", "block")
      .eq("user_id", user)
      .eq("target", actor)
      .maybeSingle(),
    db.from("preferences").select("settings").eq("user_id", user).maybeSingle(),
  ]);
  if (!block && pref?.settings.notifications !== false)
    await db.from("notifications").insert({ user_id: user, message, href });
}
export async function activity(viewer: string | undefined, ids: string[]) {
  if (!ids.length) return {};
  const db = admin();
  const [votes, comments, saves, polls] = await Promise.all([
    checked(db.from("post_votes").select("*").in("post_id", ids)),
    checked(
      db
        .from("comments")
        .select("post_id")
        .in("post_id", ids)
        .eq("deleted", false),
    ),
    viewer
      ? checked(
          db
            .from("bookmarks")
            .select("post_id,collection")
            .eq("user_id", viewer)
            .in("post_id", ids),
        )
      : [],
    checked(db.from("poll_votes").select("*").in("post_id", ids)),
  ]);
  return Object.fromEntries(
    ids.map((id) => {
      const rows = votes?.filter((v) => v.post_id === id) ?? [];
      return [
        id,
        {
          score: rows.reduce((s, v) => s + v.value, 0),
          vote: rows.find((v) => v.user_id === viewer)?.value ?? 0,
          comments: comments?.filter((c) => c.post_id === id).length ?? 0,
          collection: saves?.find((s) => s.post_id === id)?.collection,
          choices:
            polls?.filter((p) => p.post_id === id).map((p) => p.choice) ?? [],
        },
      ];
    }),
  );
}
export async function feed(
  viewer: string | undefined,
  params: URLSearchParams,
) {
  const db = admin();
  const mode = params.get("mode") || "home";
  const offset = z.coerce
    .number()
    .int()
    .min(0)
    .max(100000)
    .parse(params.get("cursor") || 0);
  const { data, error } = await db.rpc("community_feed", {
    viewer_id: viewer ?? null,
    feed_mode: mode,
    group_slug: params.get("community"),
    profile_name: params.get("username"),
    folder: params.get("collection"),
    start_at: offset,
  });
  if (error) throw error;
  const ids: string[] = data.map((item: { story_id: string }) => item.story_id);
  return {
    items: await stories(ids.slice(0, 12)),
    nextCursor: ids.length > 12 ? String(offset + 12) : null,
    searchMode: "feed",
  };
}
export async function discussion(id: string, viewer?: string) {
  const db = admin();
  const post = await checked(
    db
      .from("posts")
      .select("id")
      .eq("id", uuid.parse(id))
      .eq("status", "published")
      .maybeSingle(),
  );
  if (!post) throw new ApiError("Post unavailable", 404);
  const rows = await checked(
    db
      .from("comments")
      .select(
        "*,profiles!comments_author_id_fkey(username,display_name),comment_votes(user_id,value)",
      )
      .eq("post_id", id)
      .order("created_at"),
  );
  return (rows ?? []).map(({ comment_votes, ...row }) => ({
    ...row,
    score: comment_votes.reduce(
      (sum: number, v: { value: number }) => sum + v.value,
      0,
    ),
    vote:
      comment_votes.find((v: { user_id: string }) => v.user_id === viewer)
        ?.value ?? 0,
  }));
}
export async function social(
  parts: string[],
  method: string,
  uid: string,
  b: Record<string, unknown>,
) {
  const [kind, id, action] = parts,
    db = admin();
  const removing = method === "DELETE";
  if (kind === "me") {
    if (id === "profile") {
      const profile = z
        .object({
          username: slug.refine((s) => s.length >= 3 && s.length <= 30),
          display_name: z.string().trim().min(1).max(60),
          bio: z.string().max(500).default(""),
          avatar_url: z.url().startsWith("https://").nullable().optional(),
        })
        .parse(b);
      await checked(db.from("profiles").update(profile).eq("id", uid));
      const settings = z
        .object({
          interests: z.array(z.string().max(48)).max(25),
          city: z.string().max(100),
          language: z.string().max(20),
          currency: z.string().length(3),
          notifications: z.boolean(),
          personalized: z.boolean(),
        })
        .parse(b);
      await checked(db.from("preferences").upsert({ user_id: uid, settings }));
      return profile;
    }
    if (id === "notifications")
      return checked(
        db.from("notifications").update({ seen: true }).eq("user_id", uid),
      );
    if (id === "relationships") {
      const relation = {
        user_id: uid,
        kind: z.enum(["block", "hide", "mute", "destination"]).parse(b.kind),
        target: text.parse(b.target),
      };
      return checked(
        removing
          ? db.from("relationships").delete().match(relation)
          : db.from("relationships").upsert(relation),
      );
    }
  }
  if (kind === "users" && action === "follow") {
    const target = uuid.parse(id);
    if (target === uid) throw new ApiError("Choose another traveller.");
    const row = { user_id: uid, kind: "follow", target };
    if (removing) return checked(db.from("relationships").delete().match(row));
    await checked(db.from("relationships").upsert(row));
    await notify(target, uid, "You have a new follower", "/account");
    return {};
  }
  if (kind === "communities") {
    if (!id) {
      const group = z
        .object({
          name: z
            .string()
            .trim()
            .regex(/^[A-Za-z0-9_]{2,40}$/),
          description: text,
          rules: z.string().max(2000),
          restricted: z.boolean(),
        })
        .parse(b);
      const community = group.name.toLowerCase();
      await checked(db.rpc("new_community", { creator: uid, details: group }));
      return { community };
    }
    const community = slug.parse(id);
    const target = action === "membership" ? uid : uuid.parse(b.user_id);
    const row = { community, user_id: target };
    const membership = await checked(
      db.from("members").select("role").match(row).maybeSingle(),
    );
    if (action === "membership") {
      if (["owner", "banned"].includes(membership?.role))
        throw new ApiError("Membership is fixed.", 403);
      if (removing)
        return checked(
          db
            .from("members")
            .delete()
            .match(row)
            .in("role", ["member", "moderator"]),
        );
      if (!membership) await checked(db.from("members").insert(row));
      return {};
    }
    const group = await checked(
      db.from("communities").select("owner_id").eq("slug", community).single(),
    );
    if (group?.owner_id !== uid || target === uid)
      throw new ApiError("Owner access required", 403);
    return checked(
      db.from("members").upsert({
        ...row,
        role: z.enum(["member", "moderator", "banned"]).parse(b.role),
      }),
    );
  }
  if (kind !== "posts" && kind !== "comments")
    throw new ApiError("Unknown operation", 404);
  const isComment = kind === "comments";
  const comment = isComment
    ? await checked(
        db.from("comments").select("*").eq("id", uuid.parse(id)).single(),
      )
    : null;
  const post = await checked(
    db
      .from("posts")
      .select("*")
      .eq("id", comment?.post_id ?? uuid.parse(id))
      .eq("status", "published")
      .maybeSingle(),
  );
  if (!post) throw new ApiError("Post unavailable", 404);
  const role = post.community
    ? (
        await checked(
          db
            .from("members")
            .select("role")
            .match({ community: post.community, user_id: uid })
            .maybeSingle(),
        )
      )?.role
    : null;
  if (role === "banned")
    throw new ApiError("You are suspended from this community.", 403);
  if (action === "report")
    return checked(
      db.from("reports").insert({
        reporter: uid,
        post_id: post.id,
        comment_id: comment?.id,
        reason: text.parse(b.reason),
      }),
    );
  if (action === "moderate") {
    if (!["owner", "moderator"].includes(role) && !isAdmin(uid))
      throw new ApiError("Moderator access required", 403);
    const decision = z
      .enum(["lock", "unlock", "pin", "unpin", "remove", "dismiss"])
      .parse(b.decision);
    if (comment && decision === "remove")
      await checked(
        db.from("comments").update({ deleted: true, body: "" }).eq("id", id),
      );
    else if (decision !== "dismiss")
      await checked(
        db
          .from("posts")
          .update(
            decision === "remove"
              ? { removed: true }
              : decision.includes("lock")
                ? { locked: decision === "lock" }
                : { pinned: decision === "pin" },
          )
          .eq("id", post.id),
      );
    await checked(
      db
        .from("audit_events")
        .insert({ actor: uid, action: decision, target: id }),
    );
    const reports = db
      .from("reports")
      .update({ decision, reviewer: uid })
      .eq("post_id", post.id)
      .is("decision", null);
    if (["dismiss", "remove"].includes(decision))
      await checked(
        comment ? reports.eq("comment_id", id) : reports.is("comment_id", null),
      );
    if (decision === "remove")
      await notify(
        comment?.author_id ?? post.author_id,
        uid,
        "A moderator removed your contribution.",
        "/my-posts",
      );
    return {};
  }
  if (action === "vote") {
    if ((comment?.author_id ?? post.author_id) === uid || comment?.deleted)
      throw new ApiError("Choose another contribution.");
    const key = isComment ? "comment_id" : "post_id";
    const row = { user_id: uid, [key]: id };
    const value = z
      .union([z.literal(1), z.literal(0), z.literal(-1)])
      .parse(b.value);
    const votes = db.from(isComment ? "comment_votes" : "post_votes");
    return checked(
      value ? votes.upsert({ ...row, value }) : votes.delete().match(row),
    );
  }
  if (comment && comment.author_id === uid && removing)
    return checked(
      db.from("comments").update({ body: "", deleted: true }).eq("id", id),
    );
  if (!comment && action === "save") {
    const row = { user_id: uid, post_id: id };
    return checked(
      removing
        ? db.from("bookmarks").delete().match(row)
        : db.from("bookmarks").upsert({
            ...row,
            collection: z
              .string()
              .trim()
              .min(1)
              .max(60)
              .parse(b.collection || "Saved"),
          }),
    );
  }
  if (post.locked) throw new ApiError("Discussion locked", 403);
  if (!comment && action === "poll" && post.post_type === "Poll") {
    const choice = z
      .number()
      .int()
      .min(0)
      .max(post.extras.options.length - 1)
      .parse(b.choice);
    return checked(
      db.from("poll_votes").upsert({ user_id: uid, post_id: id, choice }),
    );
  }
  if (
    comment &&
    comment.author_id === uid &&
    !comment.deleted &&
    method === "PATCH"
  )
    return checked(
      db
        .from("comments")
        .update({ body: text.parse(b.body) })
        .eq("id", id),
    );
  if (!comment && action === "comments") {
    const parent = b.parent_id
      ? await checked(
          db
            .from("comments")
            .select("author_id,depth")
            .eq("post_id", id)
            .eq("id", uuid.parse(b.parent_id))
            .single(),
        )
      : null;
    const body = text.parse(b.body);
    const inserted = await checked(
      db
        .from("comments")
        .insert({
          author_id: uid,
          post_id: id,
          parent_id: b.parent_id,
          depth: parent ? parent.depth + 1 : 0,
          body,
        })
        .select("id")
        .single(),
    );
    const recipients = new Set<string>([parent?.author_id ?? post.author_id]);
    const mentions = Array.from(body.matchAll(/@([a-z0-9_]{3,30})/gi), (m) =>
      m[1].toLowerCase(),
    ).slice(0, 5);
    if (mentions.length)
      for (const u of (
        await db.from("profiles").select("id").in("username", mentions)
      ).data || [])
        recipients.add(u.id);
    await Promise.all(
      [...recipients].map((target) =>
        notify(
          target,
          uid,
          "New discussion on " + post.title,
          "/posts/" + id + "#" + inserted?.id,
        ),
      ),
    );
    return inserted;
  }
  throw new ApiError("Unsupported operation", 403);
}
export function isAdmin(uid: string) {
  return process.env.ADMIN_USER_IDS?.split(",").includes(uid) ?? false;
}

export async function findPublicNames(query: string) {
  const term = query.trim().replace(/^[@]|^[tu]\//i, "");
  if (term.length < 2 || term.length > 80) return [];
  const pattern = "%" + term.replace(/[\\_%]/g, "\\$&") + "%";
  const db = admin();
  const [groups, users] = await Promise.all([
    checked(
      db
        .from("communities")
        .select("slug,name")
        .ilike("name", pattern)
        .order("name")
        .limit(5),
    ),
    checked(
      db
        .from("profiles")
        .select("username")
        .ilike("username", pattern)
        .order("username")
        .limit(5),
    ),
  ]);
  return [
    ...(groups ?? []).map((g) => ({
      href: "/t/" + g.slug,
      label: "t/" + g.name,
    })),
    ...(users ?? []).map((u) => ({
      href: "/u/" + u.username,
      label: "@" + u.username,
    })),
  ];
}
