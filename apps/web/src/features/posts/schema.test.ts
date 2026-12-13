import { describe, it, expect } from "vitest";
import { draft, published } from "./schema";
const input = {
  title: "A week in Goa",
  description: "We took the coastal route for a long weekend.",
  destination: "Goa",
};
describe("trip stories", () => {
  it("accepts incomplete drafts and requires complete published stories", () => {
    const empty = { ...input, title: "", destination: "" };
    expect(draft.safeParse(empty).success).toBe(true);
    expect(published.safeParse(empty).success).toBe(false);
  });
  it("normalizes tags and preserves free trips", () => {
    const story = published.parse({
      ...input,
      tags: ["#Goa", "goa", " Solo "],
      budget_per_person: 0,
    });
    expect(story.tags).toEqual(["goa", "solo"]);
    expect(story.budget_per_person).toBe(0);
  });
  it.each([
    { budget_per_person: -1 },
    { rating: 6 },
    { duration_days: 0 },
    { start_date: "2026-03-01", end_date: "2026-02-20" },
    { currency: "ZZZ" },
    { tags: Array(11).fill("a") },
  ])("rejects invalid details %j", (entry) => {
    expect(published.safeParse({ ...input, ...entry }).success).toBe(false);
  });
});
it("accepts complete stories with every optional detail omitted", () => {
  expect(published.parse(input).currency).toBe("INR");
});
