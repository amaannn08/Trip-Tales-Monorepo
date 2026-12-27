import {
  directory,
  feed,
  getDestinationOverview,
  resolveCommunitySlug,
} from "@/features/community";
import { Action } from "@/features/community/controls";
import { DestinationSummaryCard } from "@/features/community/destination-summary";
import { currentUser } from "@/features/auth";
import { Feed } from "@/features/posts/feed";
import { notFound, redirect } from "next/navigation";
import { admin } from "@/shared/admin";

export default async function Group({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug.toLowerCase();
  const user = await currentUser();
  const groups = await directory(user?.id);
  const group = groups.find((g) => g.slug === slug);

  if (!group) {
    const resolved = resolveCommunitySlug(slug);
    if (resolved && resolved !== slug && groups.some((g) => g.slug === resolved)) {
      redirect("/t/" + resolved);
    }
    notFound();
  }

  const path = "communities/" + slug;
  const query = new URLSearchParams({ community: slug, mode: "latest" });

  const [overview, initialFeed, membersResult] = await Promise.all([
    getDestinationOverview(slug),
    feed(user?.id, query),
    group.role === "owner"
      ? admin()
          .from("members")
          .select("*,profiles(display_name)")
          .eq("community", slug)
          .neq("role", "owner")
      : Promise.resolve({ data: [] }),
  ]);

  const members = membersResult.data ?? [];
  const moderationNode = members.length ? (
    <div className="mt-4 border-t border-[var(--line)] pt-3">
      <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--hint)]">
        Member Moderation
      </div>
      <div className="space-y-2">
        {members.map((m) => (
          <div key={m.user_id} className="actions">
            <span className="text-sm text-[var(--ink)]">
              {m.profiles.display_name} · {m.role}
            </span>
            {["member", "moderator", "banned"].map((role) => (
              <Action
                key={role}
                path={path + "/role"}
                body={{ role, user_id: m.user_id }}
              >
                Set {role}
              </Action>
            ))}
          </div>
        ))}
      </div>
    </div>
  ) : null;

  return (
    <>
      <DestinationSummaryCard
        group={group}
        overview={overview}
        moderationNode={moderationNode}
      />
      <Feed initial={initialFeed} query={query.toString()} />
    </>
  );
}
