import { directory, feed, isAdmin } from "@/features/community";
import { Action } from "@/features/community/controls";
import { Settings } from "@/features/community/forms";
import { requireUser, currentUser } from "@/features/auth";
import { admin } from "@/shared/admin";
import { Feed } from "@/features/posts/feed";
import Link from "next/link";
import { notFound } from "next/navigation";
export default async function Section({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ collection?: string }>;
}) {
  const { section } = await params;
  const db = admin();
  if (section === "communities") {
    const user = await currentUser();
    return (
      <>
        <h1>Communities</h1>
        {user && (
          <details>
            <summary>Create a community</summary>
            <Settings create />
          </details>
        )}
        {(await directory(user?.id)).map((g) => (
          <div className="box" key={g.slug}>
            <Link href={"/t/" + g.slug}>
              <h2>t/{g.name}</h2>
              {g.description}
            </Link>
            <p>{g.members[0].count} members</p>
            {!["owner", "banned"].includes(g.role) && (
              <Action
                path={"communities/" + g.slug + "/membership"}
                method={g.role ? "DELETE" : "PUT"}
              >
                {g.role ? "Leave" : "Join"}
              </Action>
            )}
          </div>
        ))}
      </>
    );
  }
  if (
    !["settings", "saved", "notifications", "moderation", "admin"].includes(
      section,
    )
  )
    notFound();
  const { id } = await requireUser("/" + section);
  if (section === "settings") {
    const { data } = await db
      .from("profiles")
      .select("*")
      .eq("id", id)
      .single();
    const prefs = await db
      .from("preferences")
      .select("settings")
      .eq("user_id", id)
      .maybeSingle();
    const { data: relations } = await db
      .from("relationships")
      .select("*")
      .eq("user_id", id);
    return (
      <>
        <h1>Your profile</h1>
        <Settings profile={data} settings={prefs.data?.settings} />
        {relations?.map((r) => (
          <p key={r.kind + r.target}>
            {r.kind} · {r.target}{" "}
            <Action path="me/relationships" method="DELETE" body={r}>
              Remove
            </Action>
          </p>
        ))}
      </>
    );
  }
  if (section === "saved") {
    const groups = await db
      .from("bookmarks")
      .select("collection")
      .eq("user_id", id);
    const folder = (await searchParams).collection;
    const query = new URLSearchParams({ mode: "saved" });
    if (folder) query.set("collection", folder);
    return (
      <>
        <h1>Saved trips</h1>
        <div className="chips">
          <Link href="/saved">All</Link>
          {Array.from(new Set(groups.data?.map((g) => g.collection))).map(
            (c) => (
              <Link key={c} href={"/saved?collection=" + encodeURIComponent(c)}>
                {c}
              </Link>
            ),
          )}
        </div>
        <Feed
          key={folder}
          initial={await feed(id, query)}
          query={query.toString()}
        />
      </>
    );
  }
  if (section === "notifications") {
    const { data } = await db
      .from("notifications")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(100);
    return (
      <>
        <h1>Notifications</h1>
        <Action path="me/notifications">Mark all read</Action>
        {data?.map((n) => (
          <div className="box" key={n.id}>
            <Link href={n.href}>
              {!n.seen && "● "}
              {n.message}
            </Link>
          </div>
        ))}
        {!data?.length && <p>No notifications yet.</p>}
      </>
    );
  }
  const groups = (await directory(id)).filter((g) =>
    ["moderator", "owner"].includes(g.role),
  );
  if (section === "admin" && !isAdmin(id)) notFound();
  if (!groups.length && !isAdmin(id))
    return <p>You don’t moderate any communities yet.</p>;
  let reports = db
    .from("reports")
    .select("*,posts!inner(title,community)")
    .is("decision", null);
  if (!isAdmin(id))
    reports = reports.in(
      "posts.community",
      groups.map((g) => g.slug),
    );
  const { data } = await reports;
  return (
    <>
      <h1>Moderation</h1>
      {isAdmin(id) && (
        <div className="box">
          {await Promise.all(
            ["profiles", "posts", "reports", "embedding_jobs"].map(
              async (table) => (
                <p key={table}>
                  {table} ·{" "}
                  {
                    (
                      await db
                        .from(table)
                        .select("*", { count: "exact", head: true })
                    ).count
                  }
                </p>
              ),
            ),
          )}
        </div>
      )}
      {!data?.length && <p>No open reports</p>}
      {data?.map((r) => (
        <div key={r.id} className="box">
          <Link href={"/posts/" + r.post_id + "#" + (r.comment_id || "")}>
            {r.posts.title}
          </Link>
          <p>{r.reason}</p>
          <div className="actions">
            {["dismiss", "remove"].map((decision) => (
              <Action
                key={decision}
                path={
                  (r.comment_id
                    ? "comments/" + r.comment_id
                    : "posts/" + r.post_id) + "/moderate"
                }
                body={{ decision }}
              >
                {decision}
              </Action>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
