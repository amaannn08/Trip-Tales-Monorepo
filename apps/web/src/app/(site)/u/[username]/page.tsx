import { feed } from "@/features/community";
import { Action } from "@/features/community/controls";
import { currentUser } from "@/features/auth";
import { Feed } from "@/features/posts/feed";
import { notFound } from "next/navigation";
import { admin } from "@/shared/admin";
import Image from "next/image";
export default async function Profile({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const username = (await params).username.toLowerCase(),
    user = await currentUser(),
    db = admin();
  const { data: p } = await db
    .from("profiles")
    .select("*")
    .eq("username", username)
    .maybeSingle();
  if (!p) notFound();
  const query = new URLSearchParams({ username, mode: "latest" });
  const followers = await db
    .from("relationships")
    .select("user_id", { count: "exact" })
    .match({ kind: "follow", target: p.id });
  const follows = followers.data?.some((f) => f.user_id === user?.id);
  return (
    <>
      <div className="box">
        {p.avatar_url && (
          <Image alt="" width={72} height={72} unoptimized src={p.avatar_url} />
        )}
        <h1>{p.display_name}</h1>@{username} · {followers.count} followers
        <p>{p.bio}</p>
        {p.id !== user?.id && (
          <div className="actions">
            <Action
              path={"users/" + p.id + "/follow"}
              method={follows ? "DELETE" : "PUT"}
            >
              {follows ? "Unfollow" : "Follow"}
            </Action>
            <Action
              path="me/relationships"
              body={{ kind: "block", target: p.id }}
            >
              Block
            </Action>
          </div>
        )}
      </div>
      <Feed initial={await feed(user?.id, query)} query={query.toString()} />
    </>
  );
}
