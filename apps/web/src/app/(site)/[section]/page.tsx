import {
  DESTINATION_COMMUNITY_SLUGS,
  directory,
  feed,
  getDestinationBackdropStyle,
  isAdmin,
  resolveCommunitySlug,
  resolveDestinationPhotoVariant,
} from "@/features/community";
import { Action } from "@/features/community/controls";
import { Settings } from "@/features/community/forms";
import { requireUser, currentUser } from "@/features/auth";
import { admin } from "@/shared/admin";
import { Feed } from "@/features/posts/feed";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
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
    const allGroups = await directory(user?.id);
    const destinationGroups = allGroups
      .filter((g) => DESTINATION_COMMUNITY_SLUGS.has(g.slug))
      .sort(
        (a, b) =>
          (b.post_count ?? 0) - (a.post_count ?? 0) ||
          a.name.localeCompare(b.name),
      );
    const topicGroups = allGroups.filter(
      (g) => !DESTINATION_COMMUNITY_SLUGS.has(g.slug),
    );

    const renderGroupCard = (g: (typeof allGroups)[number]) => {
      const postCount = g.post_count ?? 0;
      const memberCount = g.members?.[0]?.count ?? 0;
      const variant = resolveDestinationPhotoVariant(g.slug, g.name);
      return (
        <article
          key={g.slug}
          className="destcard !m-0 flex flex-col justify-between overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] !p-0 text-[var(--ink)] shadow-[0_8px_32px_rgba(18,63,54,0.06)] transition hover:border-[var(--line-strong)]"
        >
          <Link
            href={"/t/" + g.slug}
            className="relative block h-[144px] w-full overflow-hidden bg-[#123f36]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={getDestinationBackdropStyle(variant, "card")}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(8,36,28,0.10) 0%, rgba(8,36,28,0.68) 100%)",
              }}
            />
            <span className="pill absolute bottom-3 left-3 z-10 rounded-full border border-white/30 bg-[#123f36]/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
              {DESTINATION_COMMUNITY_SLUGS.has(g.slug)
                ? "Destination Hub"
                : "Travel Topic"}
            </span>
          </Link>

          <div className="body flex flex-1 flex-col justify-between gap-3 p-4">
            <div>
              <Link
                href={"/t/" + g.slug}
                className="text-lg font-extrabold tracking-tight text-[var(--ink)] hover:text-[var(--primary,var(--accent-hover))]"
              >
                t/{g.name}
              </Link>
              <p className="!m-0 mt-1 line-clamp-2 text-[13px] leading-relaxed text-[var(--hint)]">
                {g.description}
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="pill rounded-full bg-[var(--mint,var(--surface-2))] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--ink)]">
                  {postCount} {postCount === 1 ? "story" : "stories"}
                </span>
                <span className="pill rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--hint)]">
                  {memberCount} {memberCount === 1 ? "member" : "members"}
                </span>
                {g.role && (
                  <span className="pill rounded-full border border-[var(--badge-emerald-border)] bg-[var(--badge-emerald-bg)] px-2.5 py-1 text-[11.5px] font-semibold capitalize text-[var(--badge-emerald-ink)]">
                    {g.role}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
                {!["owner", "banned"].includes(g.role ?? "") ? (
                  <Action
                    path={"communities/" + g.slug + "/membership"}
                    method={g.role ? "DELETE" : "PUT"}
                    className={
                      g.role
                        ? "!rounded-xl !border-[var(--line-strong)] !bg-[var(--surface-2)] !px-3.5 !py-1.5 !text-xs !font-semibold !text-[var(--ink)] transition hover:!border-[var(--accent)]"
                        : "!rounded-xl !border-transparent !bg-[var(--mint,var(--tint))] !px-3.5 !py-1.5 !text-xs !font-bold !text-[var(--ink)] transition hover:!brightness-95"
                    }
                  >
                    {g.role ? "Leave" : "Join"}
                  </Action>
                ) : (
                  <span />
                )}
                <Link
                  href={"/t/" + g.slug}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--primary,var(--accent))] hover:text-[var(--primary,var(--accent-hover))]"
                >
                  Open →
                </Link>
              </div>
            </div>
          </div>
        </article>
      );
    };

    return (
      <>
        <h1>Travel Communities</h1>
        {user && (
          <details className="mb-4">
            <summary>Create a community</summary>
            <Settings create />
          </details>
        )}
        <section className="mb-8">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 style={{ margin: 0 }}>Indian Travel Spot Subreddits</h2>
            <span className="text-xs text-[var(--hint)]">
              Visit /t/&lt;place&gt; or /&lt;place&gt; directly (e.g. /goa, /sikkim)
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {destinationGroups.map(renderGroupCard)}
          </div>
        </section>
        {topicGroups.length > 0 && (
          <section>
            <h2 style={{ margin: "0 0 12px" }}>Travel Topics &amp; Guides</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {topicGroups.map(renderGroupCard)}
            </div>
          </section>
        )}
      </>
    );
  }
  if (
    !["settings", "saved", "notifications", "moderation", "admin"].includes(
      section,
    )
  ) {
    const normalized = decodeURIComponent(section).trim().toLowerCase();
    const matchedDestination = resolveCommunitySlug(normalized);
    if (matchedDestination) {
      redirect("/t/" + matchedDestination);
    }
    const existing = (await directory()).find((g) => g.slug === normalized);
    if (existing) {
      redirect("/t/" + existing.slug);
    }
    notFound();
  }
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
