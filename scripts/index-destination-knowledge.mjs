const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const endpoint = process.env.EMBEDDING_URL;

if (!url || !key || !endpoint) {
  throw new Error(
    "Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and EMBEDDING_URL.",
  );
}

const notesUrl = new URL("/rest/v1/knowledge_notes", url);
notesUrl.search = new URLSearchParams({
  select: "id,title,summary,search_terms",
  embedding: "is.null",
  order: "id",
  limit: "100",
});
const headers = {
  apikey: key,
  "Content-Type": "application/json",
  ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}),
};
const pending = await fetch(notesUrl, {
  headers,
  signal: AbortSignal.timeout(10000),
});
if (!pending.ok)
  throw new Error("Could not load destination notes (" + pending.status + ").");
const notes = await pending.json();
let indexed = 0;
for (const note of notes) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + (process.env.EMBEDDING_TOKEN ?? ""),
    },
    body: JSON.stringify({
      input: [note.title, note.summary, note.search_terms].join(" "),
      kind: "passage",
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("Embedding request failed for " + note.id);
  const vector = await response.json();
  if (
    !Array.isArray(vector) ||
    vector.length !== 384 ||
    !vector.every(Number.isFinite)
  ) {
    throw new Error("Expected a 384-dimensional E5 vector for " + note.id);
  }

  const target = new URL(notesUrl);
  target.search = new URLSearchParams({
    id: "eq." + note.id,
    title: "eq." + note.title,
    summary: "eq." + note.summary,
    search_terms: "eq." + note.search_terms,
    embedding: "is.null",
  });
  const saved = await fetch(target, {
    method: "PATCH",
    headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify({ embedding: vector }),
    signal: AbortSignal.timeout(10000),
  });
  if (!saved.ok) throw new Error("Saving embedding failed for " + note.id);
  indexed += (await saved.json()).length;
}
console.log(
  "Indexed " +
    indexed +
    " destination notes. Run again if more than 100 were pending.",
);
