import { admin, ApiError } from "@/shared/admin";
import type { Json } from "@/shared/database";
import {
  searchPackages,
  type AgentPackageWithAgent,
  type HubTransportStop,
} from "../agents";
import type { NoteCategory } from "../knowledge";
import { stories } from "../posts";
import { z } from "zod";
import {
  DESTINATION_COMMUNITY_SLUGS,
  DESTINATION_COMMUNITY_SPECS,
  getDestinationSpec,
  matchesCommunityDestination,
  resolveCommunitySlug,
  resolveHubSlug,
} from "./destinations";
import {
  getDestinationBackdropStyle,
  resolveDestinationPhotoVariant,
  type DestinationPhotoVariant,
} from "./destination-photo";

export {
  DESTINATION_COMMUNITY_SLUGS,
  DESTINATION_COMMUNITY_SPECS,
  getDestinationBackdropStyle,
  getDestinationSpec,
  matchesCommunityDestination,
  resolveCommunitySlug,
  resolveDestinationPhotoVariant,
  resolveHubSlug,
  type DestinationPhotoVariant,
};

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
  const [groups, members, postRows] = await Promise.all([
    checked(db.from("communities").select("*,members(count)").order("name")),
    user
      ? checked(db.from("members").select("community,role").eq("user_id", user))
      : [],
    db
      .from("posts")
      .select("community")
      .eq("status", "published")
      .eq("removed", false)
      .not("community", "is", null)
      .limit(5000)
      .then((res) => (res.error ? [] : (res.data ?? []))),
  ]);
  const postCounts = new Map<string, number>();
  for (const row of postRows) {
    if (row.community) {
      postCounts.set(row.community, (postCounts.get(row.community) ?? 0) + 1);
    }
  }
  return (groups ?? []).map((g) => ({
    ...g,
    role: members?.find((m) => m.community === g.slug)?.role ?? null,
    post_count: postCounts.get(g.slug) ?? 0,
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
async function findUntaggedDestinationPostIds(
  communitySlug: string,
  excludeIds: string[],
): Promise<string[]> {
  const db = admin();
  const spec = getDestinationSpec(communitySlug);
  const terms = Array.from(
    new Set([communitySlug, ...(spec?.aliases ?? [])]),
  ).slice(0, 12);
  const orClause = terms
    .map((term) => `destination.ilike.%${term.replace(/[%_,()]/g, "")}%`)
    .join(",");

  let query = db
    .from("posts")
    .select("id,destination,title,tags")
    .eq("status", "published")
    .eq("removed", false)
    .is("community", null);

  if (orClause) {
    query = query.or(orClause);
  }

  const { data, error } = await query
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(60);
  if (error || !data) return [];

  const excluded = new Set(excludeIds);
  return data
    .filter(
      (row) =>
        !excluded.has(row.id) &&
        matchesCommunityDestination(
          communitySlug,
          row.destination,
          row.title,
          row.tags,
        ),
    )
    .map((row) => row.id);
}

export async function feed(
  viewer: string | undefined,
  params: URLSearchParams,
) {
  const db = admin();
  const mode = params.get("mode") || "home";
  const communitySlug = params.get("community")?.trim().toLowerCase() || null;
  const offset = z.coerce
    .number()
    .int()
    .min(0)
    .max(100000)
    .parse(params.get("cursor") || 0);
  const { data, error } = await db.rpc("community_feed", {
    viewer_id: viewer ?? null,
    feed_mode: mode,
    group_slug: communitySlug,
    profile_name: params.get("username"),
    folder: params.get("collection"),
    start_at: offset,
  });
  if (error) throw error;
  const ids: string[] = (data ?? []).map(
    (item: { story_id: string }) => item.story_id,
  );

  let combinedIds = ids;
  if (communitySlug && mode !== "saved" && ids.length < 13) {
    const fallbackIds = await findUntaggedDestinationPostIds(
      communitySlug,
      ids,
    );
    if (fallbackIds.length) {
      let fallbackOffset = 0;
      if (offset > 0 && ids.length === 0) {
        const { count } = await db
          .from("posts")
          .select("id", { count: "exact", head: true })
          .eq("status", "published")
          .eq("removed", false)
          .eq("community", communitySlug);
        fallbackOffset = Math.max(0, offset - (count ?? 0));
      }
      const remaining = Math.max(0, 13 - ids.length);
      combinedIds = [
        ...ids,
        ...fallbackIds.slice(fallbackOffset, fallbackOffset + remaining),
      ];
    }
  }

  return {
    items: await stories(combinedIds.slice(0, 12)),
    nextCursor: combinedIds.length > 12 ? String(offset + 12) : null,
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

export interface DestinationOverviewNote {
  id: string;
  title: string;
  summary: string;
  category: NoteCategory;
  place: string;
  relatedPlace: string | null;
  url: string;
  publisher: string;
  kind: "official" | "traveller_report";
  publishedOn: string | null;
  checkedOn: string;
}

export interface DestinationOverview {
  communitySlug: string;
  hubSlug: string;
  name: string;
  state: string | null;
  summary: string;
  permitsRequired: string | null;
  bestMonths: number[];
  avoidMonths: number[];
  avgDailyBudgetInr: number | null;
  nearestAirports: HubTransportStop[];
  nearestStations: HubTransportStop[];
  officialNotes: DestinationOverviewNote[];
  travellerNotes: DestinationOverviewNote[];
  notesByCategory: Partial<Record<NoteCategory, DestinationOverviewNote[]>>;
  packages: AgentPackageWithAgent[];
}

const NOTE_CATEGORY_PRIORITY: Record<NoteCategory, number> = {
  permits: 0,
  scam_alert: 1,
  transport: 2,
  budget: 3,
  tips: 4,
  stay: 5,
  itinerary: 6,
  food: 7,
  general: 8,
};

function parseTransportStops(value: Json): HubTransportStop[] {
  if (!Array.isArray(value)) return [];
  const stops: HubTransportStop[] = [];
  for (const item of value) {
    if (
      item &&
      typeof item === "object" &&
      !Array.isArray(item) &&
      typeof item.code === "string" &&
      typeof item.name === "string"
    ) {
      stops.push({
        code: item.code,
        name: item.name,
        distanceKm: Number(item.distanceKm) || 0,
        driveMinutes: Number(item.driveMinutes) || 0,
      });
    }
  }
  return stops;
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function normalizeNoteCategory(value: string | null | undefined): NoteCategory {
  if (
    value === "permits" ||
    value === "transport" ||
    value === "budget" ||
    value === "itinerary" ||
    value === "stay" ||
    value === "tips" ||
    value === "scam_alert" ||
    value === "food"
  ) {
    return value;
  }
  return "general";
}

/**
 * Loads the destination hub metadata, curated official/traveller knowledge notes,
 * and up to 3 matching verified travel agent packages for a travel spot subreddit.
 */
export async function getDestinationOverview(
  slug: string,
): Promise<DestinationOverview | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  const spec = getDestinationSpec(normalized);
  const resolvedHubSlug = resolveHubSlug(normalized);
  const communitySlug = spec?.slug ?? normalized;
  const candidateHubSlugs = Array.from(
    new Set(spec ? [spec.hubSlug, spec.slug] : [resolvedHubSlug, normalized]),
  );

  const db = admin();
  const hubCandidatesResult = await db
    .from("destination_hubs")
    .select("*")
    .in("slug", candidateHubSlugs);

  let hubRow =
    (hubCandidatesResult.data ?? []).find((h) => h.slug === resolvedHubSlug) ??
    hubCandidatesResult.data?.[0] ??
    null;

  if (!hubRow) {
    const aliasResult = await db
      .from("destination_hubs")
      .select("*")
      .contains("aliases", [normalized])
      .limit(1);
    hubRow = aliasResult.data?.[0] ?? null;
  }

  const placeSlugs = Array.from(
    new Set(
      spec
        ? spec.knowledgePlaceSlugs
        : [hubRow?.slug ?? resolvedHubSlug, normalized].filter(Boolean),
    ),
  );
  const safePlaces = placeSlugs.filter((p) => /^[a-z0-9-]+$/.test(p));
  const noteOrClause = safePlaces
    .flatMap((p) => [`place.eq.${p}`, `related_place.eq.${p}`])
    .join(",");

  const packageQuery = spec?.packageQuery ?? hubRow?.name ?? normalized;

  const [notesRes, packages] = await Promise.all([
    noteOrClause
      ? db
          .from("knowledge_notes")
          .select(
            "id,title,summary,category,place,related_place,knowledge_sources!inner(url,publisher,kind,published_on,checked_on)",
          )
          .or(noteOrClause)
          .limit(24)
      : Promise.resolve({ data: [], error: null }),
    searchPackages({ destination: packageQuery, limit: 3 })
      .then((items) => items.filter((pkg) => pkg.agent.verified).slice(0, 3))
      .catch(() => [] as AgentPackageWithAgent[]),
  ]);

  type RawSource = {
    url: string;
    publisher: string;
    kind: string;
    published_on: string | null;
    checked_on: string;
  };
  type RawNote = {
    id: string;
    title: string;
    summary: string;
    category: string | null;
    place: string;
    related_place: string | null;
    knowledge_sources: RawSource | RawSource[] | null;
  };

  const seenNoteIds = new Set<string>();
  const notes: DestinationOverviewNote[] = [];
  for (const row of (notesRes.data ?? []) as unknown as RawNote[]) {
    if (seenNoteIds.has(row.id)) continue;
    const src = unwrapSingle(row.knowledge_sources);
    if (!src) continue;
    seenNoteIds.add(row.id);
    notes.push({
      id: row.id,
      title: row.title,
      summary: row.summary,
      category: normalizeNoteCategory(row.category),
      place: row.place,
      relatedPlace: row.related_place,
      url: src.url,
      publisher: src.publisher,
      kind: src.kind === "official" ? "official" : "traveller_report",
      publishedOn: src.published_on,
      checkedOn: src.checked_on,
    });
  }

  notes.sort((a, b) => {
    const kindDiff =
      (a.kind === "official" ? 0 : 1) - (b.kind === "official" ? 0 : 1);
    if (kindDiff !== 0) return kindDiff;
    const catDiff =
      NOTE_CATEGORY_PRIORITY[a.category] - NOTE_CATEGORY_PRIORITY[b.category];
    if (catDiff !== 0) return catDiff;
    return a.id.localeCompare(b.id);
  });

  if (!hubRow && notes.length === 0 && packages.length === 0) {
    return null;
  }

  const officialNotes = notes.filter((n) => n.kind === "official");
  const travellerNotes = notes.filter((n) => n.kind === "traveller_report");
  const notesByCategory: Partial<
    Record<NoteCategory, DestinationOverviewNote[]>
  > = {};
  for (const note of notes) {
    const bucket = notesByCategory[note.category] ?? [];
    bucket.push(note);
    notesByCategory[note.category] = bucket;
  }

  const displayName =
    hubRow?.name ??
    normalized.charAt(0).toUpperCase() + normalized.slice(1).replace(/_/g, " ");

  return {
    communitySlug,
    hubSlug: hubRow?.slug ?? resolvedHubSlug,
    name: displayName,
    state: hubRow?.state ?? null,
    summary: hubRow?.summary ?? "",
    permitsRequired: hubRow?.permits_required ?? null,
    bestMonths: hubRow?.best_months ?? [],
    avoidMonths: hubRow?.avoid_months ?? [],
    avgDailyBudgetInr: hubRow?.avg_daily_budget_inr ?? null,
    nearestAirports: hubRow
      ? parseTransportStops(hubRow.nearest_airports)
      : [],
    nearestStations: hubRow
      ? parseTransportStops(hubRow.nearest_stations)
      : [],
    officialNotes,
    travellerNotes,
    notesByCategory,
    packages,
  };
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
