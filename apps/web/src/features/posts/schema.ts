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
export const draft = z
  .object({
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
export const published = draft.safeExtend({
  title: z.string().trim().min(5).max(150),
  destination: z.string().trim().min(2).max(120),
  description: z.string().trim().min(30).max(15000),
});
export type Story = z.output<typeof draft> &
  Pick<
    Database["public"]["Tables"]["posts"]["Row"],
    "id" | "content_version" | "author_id"
  > & {
    status: "draft" | "published";
    published_at: string | null;
    profiles: { display_name: string };
    post_media: { id: string; position: number; url: string }[];
  };
