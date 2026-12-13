import { stories } from "@/features/posts";
import { currentUser } from "@/features/auth";
import { Detail } from "@/features/posts/detail";
import { notFound } from "next/navigation";
import { z } from "zod";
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
  return (
    <>
      {(await currentUser())?.id === post.author_id && (
        <Link className="cta" href={"/posts/" + id + "/edit"}>
          Edit story
        </Link>
      )}
      <Detail item={post} />
    </>
  );
}
