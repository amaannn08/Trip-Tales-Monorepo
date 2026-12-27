import { z } from "zod";
import { admin } from "@/shared/admin";
import { embed } from "../search";

export const sourceUrl = z.url().refine((url) => {
  const parsed = new URL(url);
  return parsed.protocol === "https:" && !parsed.username && !parsed.password;
});

export const noteCategories = [
  "general",
  "permits",
  "transport",
  "budget",
  "itinerary",
  "stay",
  "tips",
  "scam_alert",
  "food",
] as const;

export type NoteCategory = (typeof noteCategories)[number];

export interface FindDestinationNotesOptions {
  destination?: string;
  category?: NoteCategory;
}

const noteCategorySchema = z.enum(noteCategories);

const notes = z.array(
  z.object({
    id: z.string(),
    title: z.string(),
    excerpt: z.string(),
    url: sourceUrl,
    publisher: z.string(),
    kind: z.enum(["official", "traveller_report"]),
    published_on: z.iso.date().nullable(),
    checked_on: z.iso.date(),
    place: z.string(),
    related_place: z.string().nullable(),
    relation: z.enum(["has_stop", "route_to"]).nullable(),
    category: noteCategorySchema.default("general"),
  }),
);

export type DestinationNote = z.output<typeof notes>[number];

export async function findDestinationNotes(
  question: string,
  opts?: FindDestinationNotesOptions,
) {
  const destination = opts?.destination?.trim() || undefined;
  const category = opts?.category
    ? noteCategorySchema.parse(opts.category)
    : undefined;
  const embedInput = destination ? `${destination} ${question}`.trim() : question;
  const vector = embedInput.trim()
    ? await embed(embedInput, "query").catch(() => null)
    : null;
  const queryVector = vector ? JSON.stringify(vector) : undefined;

  const { data, error } = await admin().rpc("find_destination_notes", {
    question,
    ...(queryVector ? { query_vector: queryVector } : {}),
    ...(destination ? { destination_filter: destination } : {}),
    ...(category ? { category_filter: category } : {}),
  });
  if (error) throw error;
  const parsed = notes.parse(data);
  return category ? parsed.filter((note) => note.category === category) : parsed;
}
