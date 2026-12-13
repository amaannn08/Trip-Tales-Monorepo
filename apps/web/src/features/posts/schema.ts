import type { Database } from "@/shared/database";
import { z } from "zod";
export const groups = ["Solo", "Couple", "Family", "Friends", "Group"] as const;
export const currencies = [
  "INR",
  "USD",
  "EUR",
  "GBP",
  "AUD",
  "CAD",
  "JPY",
  "AED",
  "THB",
  "IDR",
  "NPR",
  "LKR",
] as const;
const optional = z.string().trim().max(2000).nullish();
const list = z.array(z.string().trim().min(1).max(40)).max(10);
export const postTypes = [
  "Experience",
  "Question",
  "Discussion",
  "Photo story",
  "Itinerary",
  "Review",
  "Poll",
] as const;
export const draft = z
  .object({
    community: z
      .string()
      .regex(/^[a-z0-9_]{2,40}$/)
      .nullish(),
    post_type: z.enum(postTypes).default("Experience"),
    flair: z.string().max(40).nullish(),
    extras: z
      .object({
        options: z.array(z.string().min(1).max(120)).max(6).optional(),
        days: z.array(z.string().max(2000)).max(60).optional(),
        expenses: z
          .array(
            z.object({
              label: z.string().min(1).max(100),
              amount: z.number().nonnegative(),
              scope: z.enum(["person", "group"]),
              estimated: z.boolean(),
            }),
          )
          .max(50)
          .optional(),
      })
      .default({}),
    title: z.string().trim().max(150),
    description: z.string().trim().max(15000),
    destination: z.string().trim().max(120),
    origin: optional,
    start_date: z.iso.date().nullish(),
    end_date: z.iso.date().nullish(),
    duration_days: z.number().int().positive().max(100000).nullish(),
    budget_per_person: z.number().min(0).max(1e12).nullish(),
    currency: z.enum(currencies).default("INR"),
    rating: z.number().min(1).max(5).nullish(),
    travel_group: z.enum(groups).nullish(),
    recommendations: optional,
    things_to_avoid: optional,
    transport_modes: list.default([]),
    tags: list
      .transform((values) =>
        Array.from(
          new Set(
            values
              .map((s) => s.toLowerCase().replace(/^#/, ""))
              .filter(Boolean),
          ),
        ),
      )
      .default([]),
  })
  .refine(
    (v) => !v.start_date || !v.end_date || v.end_date >= v.start_date,
    "Check the order of your travel dates.",
  );
export const published = draft
  .safeExtend({
    title: z.string().trim().min(5).max(150),
    destination: z.string().trim().min(2).max(120),
    description: z.string().trim().min(30).max(15000),
  })
  .refine(
    (v) => v.post_type !== "Poll" || new Set(v.extras.options).size >= 2,
    "A poll needs at least two distinct options.",
  );
export type Story = z.output<typeof draft> &
  Pick<
    Database["public"]["Tables"]["posts"]["Row"],
    "id" | "content_version" | "author_id"
  > & {
    status: "draft" | "published";
    published_at: string | null;
    locked?: boolean;
    pinned?: boolean;
    removed?: boolean;
    profiles: { display_name: string; username?: string };
    post_media: { id: string; position: number; url: string }[];
    reddit_story_sources?: {
      subreddit: string;
      url: string;
      posted_on: string | null;
      replies: { url: string; summary: string }[];
    } | null;
  };
