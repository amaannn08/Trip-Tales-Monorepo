import { admin } from "@/shared/admin";
import { z } from "zod";
export async function runJobs() {
  const db = admin();
  const files = await db
    .from("media_cleanup")
    .select("path")
    .lte("available_at", new Date().toISOString())
    .limit(50);
  if (files.error) throw files.error;
  const paths = files.data.map((row) => row.path);
  if (paths.length) {
    const result = await db.storage.from("post-media").remove(paths);
    if (!result.error)
      await db.from("media_cleanup").delete().in("path", paths);
  }
  if (!process.env.EMBEDDING_URL) return { indexed: false };
  const job = await db.rpc("claim_story");
  if (job.error) throw job.error;
  const post = job.data[0];
  if (!post) return { indexed: false };
  const heading = [post.destination, post.title, ...post.tags]
    .join(" ")
    .slice(0, 200);

  const response = await fetch(process.env.EMBEDDING_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + process.env.EMBEDDING_TOKEN,
    },
    body: JSON.stringify({
      input: post.search_text,
      kind: "document",
      heading,
    }),
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw Error("Document embedding failed");
  const vectors = z
    .array(z.array(z.number()).length(384))
    .min(1)
    .parse(await response.json());
  const saved = await db.rpc("finish_story", {
    story: post.id,
    revision: post.content_version,
    encoder: "multilingual-e5-small-v1",
    vectors,
  });
  if (saved.error) throw saved.error;
  return { indexed: saved.data };
}
