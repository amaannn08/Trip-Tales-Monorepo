import { directory, feed } from "@/features/community";
import { Action } from "@/features/community/controls";
import { currentUser } from "@/features/auth";
import { Feed } from "@/features/posts/feed";
import { notFound } from "next/navigation";
import { admin } from "@/shared/admin";
import Link from "next/link";
export default async function Group({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug.toLowerCase(),
    user = await currentUser();
  const group = (await directory(user?.id)).find((g) => g.slug === slug);
  if (!group) notFound();
  const path = "communities/" + slug;
  const query = new URLSearchParams({ community: slug, mode: "latest" });
  const members =
    group.role === "owner"
      ? (
          await admin()
            .from("members")
            .select("*,profiles(display_name)")
            .eq("community", slug)
            .neq("role", "owner")
        ).data
      : [];
  return (
    <>
      <div className="box">
        <h1>t/{group.name}</h1>
        <p>{group.description}</p>
        <p>{group.rules}</p>
        <div className="actions">
          {!["owner", "banned"].includes(group.role) && (
            <Action
              path={path + "/membership"}
              method={group.role ? "DELETE" : "PUT"}
            >
              {group.role ? "Leave" : "Join"}
            </Action>
          )}
          <Link href={"/posts/new?community=" + slug}>Create post</Link>
          <Action path="me/relationships" body={{ kind: "mute", target: slug }}>
            Mute
          </Action>
        </div>
        {members?.map((m) => (
          <div key={m.user_id} className="actions">
            {m.profiles.display_name} · {m.role}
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
      <Feed initial={await feed(user?.id, query)} query={query.toString()} />
    </>
  );
}
