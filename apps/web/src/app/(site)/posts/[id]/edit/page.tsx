import { stories } from "@/features/posts";
import { requireUser } from "@/features/auth";
import { Editor } from "@/features/posts/editor";
import { notFound } from "next/navigation";
import { z } from "zod";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const user = await requireUser("/posts/" + id + "/edit");
  const [post] = await stories([id], user.id);
  if (!post) notFound();
  return <Editor item={post} />;
}
