import { admin, ApiError } from "@/shared/admin";
import { client } from "@/shared/server";
import { draft, published, type Story } from "./schema";
export { draft, published, type Story };
export async function stories(ids?: string[], owner?: string) {
  if (ids && !ids.length) return [];
  const db = await client();
  let query = db
    .from("posts")
    .select(
      "id,author_id,community,post_type,flair,locked,pinned,removed,extras,title,description,destination,origin,start_date,end_date,duration_days,budget_per_person,currency,travel_group,transport_modes,rating,recommendations,things_to_avoid,tags,status,published_at,content_version,profiles!posts_author_id_fkey(display_name,username),post_media(id,path,position),reddit_story_sources(subreddit,url,posted_on,replies)",
    )
    .order("updated_at", { ascending: false });
  if (ids) query = query.in("id", ids);
  if (owner) query = query.eq("author_id", owner);
  else query = query.eq("status", "published");
  const { data, error } = await query;
  if (error) throw error;
  const rows = data as unknown as (Omit<Story, "post_media"> & {
    post_media: Array<{ path: string; id: string; position: number }>;
  })[];
  const paths = rows.flatMap((row) =>
    row.post_media.map((photo) => photo.path),
  );
  const signed = paths.length
    ? (await admin().storage.from("post-media").createSignedUrls(paths, 1800))
        .data
    : [];
  const urls = new Map(signed?.map((s) => [s.path, s.signedUrl]));
  return rows
    .map((row) => ({
      ...row,
      post_media: row.post_media
        .map(({ id, position, path }) => ({
          id,
          position,
          url: urls.get(path) || "",
        }))
        .sort((a, b) => a.position - b.position),
    }))
    .sort((a, b) => (ids ? ids.indexOf(a.id) - ids.indexOf(b.id) : 0));
}
export async function save(
  owner: string,
  id: string | undefined,
  changes: unknown,
  version: number,
  status?: string,
) {
  const body = (status === "published" ? published : draft).parse(changes);
  const table = admin().from("posts");
  const operation = id
    ? table
        .update({ ...body, ...(status ? { status } : {}) })
        .eq("author_id", owner)
        .eq("id", id)
        .eq("content_version", version)
    : table.insert({ ...body, author_id: owner });
  const { data, error } = await operation
    .select("id,content_version,status")
    .maybeSingle();
  if (error?.code === "42501")
    throw new ApiError("Join this community to post.", 403);
  if (error) throw error;
  if (!data)
    throw new ApiError("This story changed. Reload before saving.", 409);
  return data;
}
