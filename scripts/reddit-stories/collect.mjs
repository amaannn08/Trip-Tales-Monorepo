import { mkdir, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseArgs } from "node:util";

const require = createRequire(
  new URL("../../apps/web/package.json", import.meta.url),
);
const { JSDOM } = require("jsdom");
const cacheAge = 24 * 60 * 60 * 1000;
const { values } = parseArgs({
  options: {
    query: { type: "string", multiple: true },
    url: { type: "string", multiple: true },
    out: { type: "string" },
    limit: { type: "string", default: "8" },
    refresh: { type: "boolean" },
  },
});
const limit = Number(values.limit);
if (
  !values.out ||
  !(values.query?.length || values.url?.length) ||
  !Number.isInteger(limit) ||
  limit < 1 ||
  limit > 30
) {
  throw Error(
    "Pass --out DIRECTORY and one or more --query or --url options. --limit must be 1–30.",
  );
}
if (!process.env.TINYFISH_API_KEY) throw Error("Missing TINYFISH_API_KEY");
const headers = {
  Authorization: "Bearer " + process.env.TINYFISH_API_KEY,
  Accept: "application/json, text/event-stream",
  "Content-Type": "application/json",
};
let id = 0;
async function request(method, params) {
  const payload = { jsonrpc: "2.0", method, params };
  if (method !== "notifications/initialized") payload.id = ++id;
  const response = await fetch("https://agent.tinyfish.ai/mcp", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(90000),
    redirect: "error",
  });
  if (!response.ok)
    throw Error("TinyFish " + method + " returned HTTP " + response.status);
  const session = response.headers.get("Mcp-Session-Id");
  if (session) headers["Mcp-Session-Id"] = session;
  if (payload.id === undefined) return;
  const content = await response.text();
  const message = response.headers
    .get("Content-Type")
    ?.includes("text/event-stream")
    ? content
        .split(/\r?\n\r?\n/)
        .flatMap((event) => {
          const data = event
            .split("\n")
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.slice(5).trimStart())
            .join("\n");
          return data ? [JSON.parse(data)] : [];
        })
        .find((event) => event.id === payload.id)
    : JSON.parse(content);
  if (!message?.result || message.result.isError)
    throw Error("TinyFish MCP call failed: " + (params.name ?? method));
  return message.result;
}
async function call(name, args) {
  const result = await request("tools/call", { name, arguments: args });
  return (
    result.structuredContent ??
    JSON.parse(result.content.find((item) => item.type === "text").text)
  );
}

function repliesFromHtml(html) {
  const { window } = new JSDOM(html);
  try {
    return Array.from(
      window.document.querySelectorAll("shreddit-comment"),
    ).flatMap((comment) => {
      const author = comment.getAttribute("author");
      const permalink = comment.getAttribute("permalink");
      const body = comment
        .querySelector('[slot="comment"]')
        ?.textContent.trim();
      const date = comment
        .querySelector("faceplate-timeago")
        ?.getAttribute("ts");
      if (
        !body ||
        !permalink?.startsWith("/r/") ||
        !author ||
        /^\[deleted\]$|^AutoModerator$/i.test(author)
      )
        return [];
      return [
        { url: "https://www.reddit.com" + permalink, date: date ?? null, body },
      ];
    });
  } finally {
    window.close();
  }
}

const initialized = await request("initialize", {
  protocolVersion: "2025-11-25",
  capabilities: {},
  clientInfo: { name: "trip-tales-reddit", version: "1" },
});
headers["MCP-Protocol-Version"] = initialized.protocolVersion;
await request("notifications/initialized", {});
const urls = [...(values.url ?? [])];
for (const query of values.query ?? []) {
  const search = await call("search", { query, include_domains: "reddit.com" });
  urls.push(...search.results.map((result) => result.url));
}

const candidates = new Map();
for (const url of urls) {
  const parsed = new URL(url);
  if (
    !["reddit.com", "www.reddit.com", "old.reddit.com"].includes(
      parsed.hostname,
    )
  )
    continue;
  const thread = parsed.pathname.match(
    /^\/r\/([\w]+)\/comments\/([a-z0-9]+)(?:\/([a-z0-9_-]+))?/i,
  );
  if (!thread) continue;
  const [, subreddit, id, slug] = thread;
  candidates.set(
    id,
    "https://www.reddit.com/r/" +
      subreddit +
      "/comments/" +
      id +
      "/" +
      (slug && slug !== "comment" ? slug + "/" : ""),
  );
}
const selected = [...candidates].slice(0, limit);
if (!selected.length) throw Error("No Reddit threads found");
await mkdir(values.out, { recursive: true, mode: 0o700 });
const pending = [];
for (const [id, url] of selected) {
  const path = join(values.out, id + ".json");
  const cached = await stat(path).catch((error) => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  if (values.refresh || !cached || Date.now() - cached.mtimeMs > cacheAge)
    pending.push(url);
}
const failures = [];
let count = 0;
for (let i = 0; i < pending.length; i += 5) {
  const batch = await call("fetch_content", {
    urls: pending.slice(i, i + 5),
    links: true,
    page_metadata: true,
    purpose:
      "Read the actual post and visible firsthand travel replies, with their permalinks.",
  });
  const pages = batch.results?.length
    ? await call("fetch_content", {
        urls: batch.results.map((item) => item.url),
        format: "html",
        include_selectors: ["shreddit-comment"],
        purpose:
          "Map visible Reddit replies to their exact comment permalinks.",
      })
    : { results: [] };
  const comments = new Map(
    pages.results.map((page) => [page.url, repliesFromHtml(page.text)]),
  );
  for (const item of batch.results ?? []) {
    const id = new URL(item.url).pathname.split("/")[4];
    await writeFile(
      join(values.out, id + ".json"),
      JSON.stringify(
        {
          ...item,
          replies: comments.get(item.url) ?? [],
          checked_on: new Date().toISOString().slice(0, 10),
        },
        null,
        2,
      ),
      { mode: 0o600 },
    );
    count++;
  }
  failures.push(...(batch.errors ?? []));
  failures.push(
    ...(pages.errors ?? []).map((error) => ({ ...error, stage: "replies" })),
  );
}
await writeFile(
  join(values.out, "errors.json"),
  JSON.stringify(failures, null, 2),
  { mode: 0o600 },
);
console.log(
  "Fetched " +
    count +
    " of " +
    pending.length +
    " pending threads. Reused " +
    (selected.length - pending.length) +
    " cached threads.",
);
