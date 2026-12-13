import { z } from "zod";
import { admin, ApiError } from "@/shared/admin";
import { stories } from "../posts";
import { currencies, groups } from "../posts/schema";
const text = z.string().trim().max(160).optional();
const amount = z.coerce.number().min(0).max(1e12).optional();
const filter = z.object({
  q: text,
  destination: text,
  origin: text,
  tag: text,
  travelGroup: z.enum(groups).optional(),
  currency: z.enum(currencies).optional(),
  minBudget: amount,
  maxBudget: amount,
  rating: z.coerce.number().min(1).max(5).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  duration: z.coerce.number().int().positive().max(100000).optional(),
  sort: z.enum(["latest", "rating", "budget", "relevance"]).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  cursor: text,
});
const cache = new Map<string, { expires: number; value: number[] }>();
export async function embed(input: string, kind: "query" | "passage") {
  const endpoint = process.env.EMBEDDING_URL;
  if (!endpoint) throw Error("Embedding service disabled");
  const hit = cache.get(input);
  if (kind === "query" && hit && hit.expires > Date.now()) return hit.value;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + process.env.EMBEDDING_TOKEN,
    },
    body: JSON.stringify({ input, kind }),
    signal: AbortSignal.timeout(kind === "query" ? 2500 : 30000),
    cache: "no-store",
  });
  if (!response.ok) throw Error("Embedding service unavailable");
  const value = z
    .array(z.number())
    .length(384)
    .parse(await response.json());
  if (kind === "query") {
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(input, { expires: Date.now() + 300000, value });
  }
  return value;
}
export async function search(params: URLSearchParams) {
  const { cursor, ...filters } = filter.parse(
    Object.fromEntries([...params].filter(([, v]) => v.trim())),
  );
  if (
    filters.minBudget !== undefined ||
    filters.maxBudget !== undefined ||
    filters.sort === "budget"
  )
    filters.currency ??= "INR";
  if ((filters.minBudget ?? 0) > (filters.maxBudget ?? Infinity))
    throw new ApiError("Minimum exceeds maximum budget.");
  const offset = cursor
    ? Number(Buffer.from(cursor, "base64url").toString())
    : 0;
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000)
    throw new ApiError("Invalid cursor");
  const vector = filters.q
    ? await embed(filters.q, "query").catch(() => null)
    : null;
  const { data, error } = await admin().rpc("find_stories", {
    filters: { ...filters, offset },
    query_vector: vector,
  });
  if (error) throw error;
  const ids = data.map((row: { story_id: string }) => row.story_id);
  return {
    items: await stories(ids.slice(0, filters.limit)),
    nextCursor:
      ids.length > filters.limit
        ? Buffer.from(String(offset + filters.limit)).toString("base64url")
        : null,
    searchMode: vector ? "hybrid" : "keyword",
  };
}
export { runJobs } from "./worker";
