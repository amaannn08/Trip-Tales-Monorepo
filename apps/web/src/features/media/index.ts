import sharp from "sharp";
import { admin, ApiError } from "@/shared/admin";
import { z } from "zod";
export async function media(
  owner: string,
  story: string,
  method: string,
  body: Record<string, unknown>,
  photo?: string,
) {
  const db = admin(),
    bucket = db.storage.from("post-media");
  if (method === "DELETE" && photo) {
    const { error } = await db
      .from("post_media")
      .delete()
      .eq("post_id", story)
      .eq("id", z.uuid().parse(photo));
    if (error) throw error;
    return {};
  }
  if (method === "PATCH") {
    const ids = z.array(z.uuid()).max(8).parse(body.ids);
    const { error } = await db.rpc("order_photos", {
      story,
      owner_id: owner,
      ids,
    });
    if (error) throw new ApiError("Gallery changed. Reload to reorder.", 409);
    return {};
  }
  if (method !== "POST") throw new ApiError("Unsupported operation");
  const prefix = owner + "/" + story + "/";
  const cleanup = async (path: string) => {
    const { error } = await db.from("media_cleanup").insert({
      path,
      available_at: new Date(Date.now() + 10800000).toISOString(),
    });
    if (error) throw error;
  };
  if (!body.upload) {
    const upload = crypto.randomUUID();
    const path = prefix + upload + ".pending";
    await cleanup(path);
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error) throw error;
    return { upload, url: data.signedUrl };
  }
  const path = prefix + z.uuid().parse(body.upload) + ".pending";
  const { data } = await bucket.download(path);
  if (!data) throw new ApiError("Upload missing. Try again.");
  const source = sharp(Buffer.from(await data.arrayBuffer()), {
    limitInputPixels: 40000000,
  });
  const meta = await source.metadata().catch(() => null);
  if (!meta || !["jpeg", "png", "webp"].includes(meta.format))
    throw new ApiError("Choose a JPEG, PNG or WebP image.");
  const output = await source
    .rotate()
    .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
  const object_path = prefix + crypto.randomUUID() + ".webp";
  await cleanup(object_path);
  const result = await bucket.upload(object_path, output, {
    contentType: "image/webp",
  });
  if (result.error) throw result.error;
  const saved = await db.rpc("add_photo", {
    story,
    owner_id: owner,
    object_path,
  });
  if (saved.error)
    throw new ApiError(
      "Could not attach photo. Check the eight-photo limit.",
      409,
    );
  await bucket.remove([path]);
  return saved.data;
}
