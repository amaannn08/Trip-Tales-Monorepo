import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { parseArgs } from "node:util";
import { published } from "../../apps/web/src/features/posts/schema.ts";
import { resolveCommunitySlug as resolveDestinationCommunity } from "../../apps/web/src/features/community/destinations.ts";

export function resolveCommunitySlug(destination, options) {
  return resolveDestinationCommunity(destination, {
    fallbackIndia: true,
    ...options,
  });
}

const require = createRequire(
  new URL("../../apps/web/package.json", import.meta.url),
);
const { z } = require("zod");
const { createClient } = require("@supabase/supabase-js");
const username = "trip_tales_reddit";
const threadPattern =
  /^https:\/\/www\.reddit\.com\/r\/([A-Za-z0-9_]+)\/comments\/([a-z0-9]+)\/[a-z0-9_-]+\/$/;
const reviewedText = (min, max) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine(
      (value) =>
        !/\b(?:u\/\w+|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\d{10,})\b/i.test(value),
      "Remove Reddit handles and contact information",
    );
const manifestStory = z
  .object({
    url: z.string().regex(threadPattern),
    posted_on: z.iso.date().nullable(),
    checked_on: z.iso.date(),
    title: reviewedText(5, 150),
    destination: reviewedText(2, 120),
    description: reviewedText(100, 15000),
    tags: z.array(z.string()).max(10),
    replies: z
      .array(
        z.object({
          url: z.url(),
          summary: reviewedText(30, 350),
        }),
      )
      .max(5)
      .default([]),
  })
  .superRefine((entry, context) => {
    const [, subreddit, thread] = entry.url.match(threadPattern) ?? [];
    const expected =
      "https://www.reddit.com/r/" +
      subreddit +
      "/comments/" +
      thread +
      "/comment/";
    const urls = new Set();
    entry.replies.forEach(({ url }, index) => {
      if (
        !url.startsWith(expected) ||
        !/^[a-z0-9]+\/$/.test(url.slice(expected.length)) ||
        urls.has(url)
      )
        context.addIssue({
          code: "custom",
          path: ["replies", index, "url"],
          message: "Expected a distinct reply permalink from this thread",
        });
      urls.add(url);
    });
  });

function reviewedRows(input) {
  const seen = new Set();
  return z
    .array(manifestStory)
    .parse(input)
    .map((entry) => {
      const [, subreddit, thread_id] = entry.url.match(threadPattern);
      if (seen.has(thread_id))
        throw Error("Duplicate Reddit thread " + thread_id);
      seen.add(thread_id);
      const community = resolveCommunitySlug(entry.destination, {
        title: entry.title,
        tags: entry.tags,
      });
      const story = published.parse({
        ...(community ? { community } : {}),
        title: entry.title,
        destination: entry.destination,
        description: entry.description,
        tags: entry.tags,
        recommendations:
          entry.replies.map((reply) => reply.summary).join("\n\n") || null,
      });
      const { url, posted_on, checked_on, replies } = entry;
      return {
        source: { subreddit, thread_id, url, posted_on, checked_on, replies },
        story,
      };
    });
}

function localClient() {
  const url = new URL(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  );
  if (
    !process.argv.includes("--hosted") &&
    (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
      url.protocol !== "http:")
  ) {
    throw Error("Use the local Supabase URL for this importer (or pass --hosted)");
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw Error("Missing SUPABASE_SERVICE_ROLE_KEY");
  return createClient(url.origin, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function checked(result) {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

async function editorialProfile(db) {
  const profile = checked(
    await db
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle(),
  );
  if (profile) {
    const { user } = checked(await db.auth.admin.getUserById(profile.id));
    if (user.app_metadata?.trip_tales_editor !== "reddit")
      throw Error("Editorial username is in use");
    return profile.id;
  }
  const email = "reddit-stories@trip-tales.example";
  const created = await db.auth.admin.createUser({
    email,
    email_confirm: true,
    app_metadata: { trip_tales_editor: "reddit" },
  });
  let user = created.data?.user;
  if (
    created.error?.code === "email_exists" ||
    created.error?.code === "user_already_exists"
  ) {
    let page = 1;
    do {
      const { users, nextPage } = checked(
        await db.auth.admin.listUsers({ page, perPage: 100 }),
      );
      user = users.find((entry) => entry.email === email);
      page = nextPage;
    } while (!user && page);
  } else {
    checked(created);
  }
  if (user?.app_metadata?.trip_tales_editor !== "reddit")
    throw Error("Editorial email is in use");
  checked(
    await db
      .from("profiles")
      .update({
        username,
        display_name: "Trip Tales · Reddit stories",
      })
      .eq("id", user.id)
      .select("id")
      .single(),
  );
  return user.id;
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    apply: { type: "boolean" },
    hosted: { type: "boolean" },
    only: { type: "string" },
    limit: { type: "string" },
    restore: { type: "boolean" },
    withdraw: { type: "string", multiple: true },
  },
});
if (values.withdraw?.length) {
  if (positionals.length || values.only || values.limit || values.restore)
    throw Error("Pass only --withdraw ID and optional --apply");
  const ids = z.array(z.string().regex(/^[a-z0-9]+$/)).parse(values.withdraw);
  if (!values.apply) console.log("Dry run. Would withdraw:", ids.join(", "));
  else {
    const db = localClient();
    for (const thread of ids) {
      const changed = checked(
        await db.rpc("withdraw_reddit_story", { thread }),
      );
      console.log(
        thread,
        changed ? "withdrawn" : "already absent or withdrawn",
      );
    }
  }
} else {
  if (positionals.length !== 1)
    throw Error(
      "Usage: node import.mjs reviewed.json [--only DESTINATION] [--limit N] [--apply]",
    );
  const limit = values.limit
    ? z.coerce.number().int().positive().parse(values.limit)
    : undefined;
  const rows = reviewedRows(JSON.parse(await readFile(positionals[0], "utf8")))
    .filter(
      ({ story }) =>
        !values.only ||
        story.destination.toLowerCase() === values.only.toLowerCase(),
    )
    .slice(0, limit);
  if (!rows.length) throw Error("No reviewed stories match the selection");
  const counts = new Map();
  const db = values.apply ? localClient() : null;
  const editor = db ? await editorialProfile(db) : null;
  for (const { source, story } of rows) {
    const result = db
      ? checked(
          await db.rpc(
            values.restore ? "restore_reddit_story" : "import_reddit_story",
            { editor, source, story },
          ),
        )
      : "reviewed";
    const label = story.destination + " · " + result;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  for (const [label, count] of counts) console.log(label + " " + count);
}
