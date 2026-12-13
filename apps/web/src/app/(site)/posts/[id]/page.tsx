import { stories } from "@/features/posts";
import { currentUser } from "@/features/auth";
import { Detail } from "@/features/posts/detail";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Discussion } from "@/features/community/controls";
import { directory, isAdmin } from "@/features/community";
import Link from "next/link";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [post] = await stories([id]);
  if (!post) notFound();
  const uid = (await currentUser())?.id;
  const mod =
    !!uid &&
    (isAdmin(uid) ||
      (await directory(uid)).some(
        (g) =>
          g.slug === post.community && ["owner", "moderator"].includes(g.role),
      ));
  return (
    <>
      {uid === post.author_id && (
        <Link className="cta" href={"/posts/" + id + "/edit"}>
          Edit story
        </Link>
      )}
      <Detail item={post} />
      <Discussion post={post} uid={uid} mod={mod} />
    </>
  );
}
