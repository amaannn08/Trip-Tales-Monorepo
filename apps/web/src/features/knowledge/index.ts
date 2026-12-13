import { z } from "zod";
import { admin } from "@/shared/admin";
import { embed } from "../search";

export const sourceUrl = z.url().refine((url) => {
  const parsed = new URL(url);
  return parsed.protocol === "https:" && !parsed.username && !parsed.password;
});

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
  }),
);

export async function findDestinationNotes(question: string) {
  const vector = await embed(question, "query").catch(() => null);
  const { data, error } = await admin().rpc("find_destination_notes", {
    question,
    ...(vector ? { query_vector: vector } : {}),
  });
  if (error) throw error;
  return notes.parse(data);
}
