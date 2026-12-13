"use client";
import { useRouter } from "next/navigation";
import { useState, useRef } from "react";
import Image from "next/image";
import { draft, published, currencies, groups, type Story } from "./schema";
import { compress } from "../media/upload";
import { Detail } from "./detail";
async function api(path: string, method = "GET", body?: unknown) {
  const response = await fetch("/api/posts" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Request failed");
  return result;
}
export function Editor({ item }: { item?: Story }) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [post, setPost] = useState(item);
  const [preview, setPreview] = useState<Story>();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const live = post?.status === "published";
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setPreview(undefined);
    try {
      await action();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function values(full: boolean) {
    const data = Object.fromEntries(new FormData(ref.current!));
    const fields: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (["tags", "transport_modes"].includes(key))
        fields[key] = String(value)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      else if (["duration_days", "budget_per_person", "rating"].includes(key))
        fields[key] = value ? Number(value) : null;
      else
        fields[key] =
          value ||
          (["title", "description", "destination"].includes(key) ? "" : null);
    }
    const parsed = (full ? published : draft).safeParse(fields);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw Error(issue.path.join(" ") + " " + issue.message);
    }
    return parsed.data;
  }
  async function ensure() {
    if (post) return post;
    const { id } = await api("", "POST", values(false));
    const created = await api("/" + id);
    setPost(created);
    window.history.replaceState(null, "", "/posts/" + id + "/edit");
    return created as Story;
  }
  async function submit(action: string) {
    const data = values(action === "publish" || action === "preview");
    if (action === "preview") {
      setPreview({
        ...post,
        ...data,
        post_media: post?.post_media || [],
        profiles: post?.profiles || { display_name: "Traveller" },
      } as Story);
      return;
    }
    const row = await ensure();
    if (action === "publish" || action === "unpublish" || post) {
      const path = "/" + row.id + (action === "save" ? "" : "/" + action);
      await api(path, action === "save" ? "PATCH" : "POST", {
        ...data,
        content_version: row.content_version,
      });
    }
    if (action === "publish") {
      router.replace("/posts/" + row.id);
      return;
    }
    setPost(await api("/" + row.id));
    setNotice("Draft saved.");
  }
  async function photos(files: File[]) {
    if (files.length + (post?.post_media.length || 0) > 8)
      throw Error("Choose up to eight photos.");
    const row = await ensure();
    const path = "/" + row.id + "/media";
    for (const file of files) {
      const body = await compress(file);
      const { url, upload } = await api(path, "POST", {});
      const response = await fetch(url, {
        method: "PUT",
        body,
        headers: { "Content-Type": body.type },
      });
      if (!response.ok) throw Error("Upload failed. Retry this photo.");
      await api(path, "POST", { upload });
      setPost(await api("/" + row.id));
    }
  }
  async function reorder(i: number, to: number) {
    if (!post) return;
    const ids = post.post_media.map((p) => p.id);
    const [id] = ids.splice(i, 1);
    ids.splice(to, 0, id);
    await api("/" + post.id + "/media", "PATCH", { ids });
    setPost(await api("/" + post.id));
  }
  return (
    <div className="editor">
      <h1>{item ? "Edit your story" : "Share a trip"}</h1>
      <form
        ref={ref}
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => submit("publish"));
        }}
      >
        <fieldset disabled={busy}>
          <label>
            Title
            <input
              name="title"
              defaultValue={item?.title}
              placeholder="Five days in Jibhi under ₹12,000"
            />
          </label>
          <label>
            Destination
            <input
              name="destination"
              defaultValue={item?.destination}
              placeholder="Jibhi, Himachal Pradesh"
            />
          </label>
          <label>
            Your experience
            <textarea
              name="description"
              rows={7}
              defaultValue={item?.description}
              placeholder="What stood out? What would you do differently?"
            />
          </label>
          <label>
            Add photos (up to 8)
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                e.target.value = "";
                if (files.length) void run(() => photos(files));
              }}
            />
          </label>
          {live && (
            <p>Photo changes appear on the published story immediately.</p>
          )}
          <div className="photos">
            {post?.post_media.map((photo, i) => (
              <div key={photo.id}>
                {photo.url && (
                  <Image
                    src={photo.url}
                    alt={"Photo " + (i + 1)}
                    width={150}
                    height={108}
                    unoptimized
                  />
                )}
                {i === 0 ? (
                  <strong>Cover</strong>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => run(() => reorder(i, 0))}
                    >
                      Make cover
                    </button>
                    <button
                      type="button"
                      onClick={() => run(() => reorder(i, i - 1))}
                    >
                      Move left
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() =>
                    run(async () => {
                      await api(
                        "/" + post.id + "/media/" + photo.id,
                        "DELETE",
                        {},
                      );
                      setPost(await api("/" + post.id));
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <details>
            <summary>Trip details</summary>
            <div className="fields">
              {(
                [
                  ["origin", "Starting from", "text"],
                  ["start_date", "Start date", "date"],
                  ["end_date", "End date", "date"],
                  ["duration_days", "Days", "number"],
                  ["budget_per_person", "Budget per person", "number"],
                  ["rating", "Rating out of 5", "number"],
                ] as const
              ).map(([key, label, type]) => (
                <label key={key}>
                  {label}
                  <input
                    name={key}
                    type={type}
                    step={type === "number" ? "any" : undefined}
                    defaultValue={item?.[key] ?? ""}
                  />
                </label>
              ))}
              <label>
                Currency
                <select name="currency" defaultValue={item?.currency}>
                  {currencies.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Travel group
                <select
                  name="travel_group"
                  defaultValue={item?.travel_group ?? ""}
                >
                  <option value="">Select</option>
                  {groups.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Transport (comma separated)
                <input
                  name="transport_modes"
                  defaultValue={item?.transport_modes.join(", ")}
                />
              </label>
            </div>
          </details>
          <details>
            <summary>Tips and recommendations</summary>
            <label>
              Things to do
              <textarea
                name="recommendations"
                defaultValue={item?.recommendations || ""}
              />
            </label>
            <label>
              Things to avoid
              <textarea
                name="things_to_avoid"
                defaultValue={item?.things_to_avoid || ""}
              />
            </label>
          </details>
          <label>
            Tags (comma separated)
            <input
              name="tags"
              defaultValue={item?.tags.join(", ")}
              placeholder="mountains, budget, winter"
            />
          </label>
          <div className="actions">
            <button className="cta">{live ? "Update post" : "Publish"}</button>
            <button
              type="button"
              onClick={() => run(() => submit(live ? "unpublish" : "save"))}
            >
              {live ? "Unpublish" : "Save draft"}
            </button>
            <button type="button" onClick={() => run(() => submit("preview"))}>
              Preview
            </button>
            {post && (
              <button
                type="button"
                onClick={() => {
                  if (confirm("Delete this story and its photos?"))
                    void run(async () => {
                      await api("/" + post.id, "DELETE", {
                        content_version: post.content_version,
                      });
                      router.replace("/my-posts");
                    });
                }}
              >
                Delete
              </button>
            )}
          </div>
        </fieldset>
      </form>
      <div role="status">{busy ? "Saving…" : notice}</div>
      {preview && <Detail item={preview} />}
    </div>
  );
}
