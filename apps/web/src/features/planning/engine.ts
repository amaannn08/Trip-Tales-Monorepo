import { z } from "zod";
import { trip } from "../travel/contracts";
const time = z.iso.time({ precision: -1 });
export const request = trip
  .safeExtend({
    budget: z.number().int().min(0).max(1e11),
    scope: z.enum(["group", "person"]),
    pace: z.enum(["Relaxed", "Balanced", "Packed"]),
    interests: z.string().max(500),
    reserve: z.number().int().min(0).max(50).default(10),
    timezone: z
      .string()
      .refine((s) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: s });
          return true;
        } catch {
          return false;
        }
      })
      .default("Asia/Kolkata"),
  })
  .refine((t) => dayCount(t) <= 31, "Choose a trip up to 31 days.");
function dayCount(t: { start: string; end: string }) {
  return Math.round((Date.parse(t.end) - Date.parse(t.start)) / 86400000) + 1;
}
const activity = z.object({
  title: z.string().trim().min(1).max(200),
  start: time,
  end: time,
  travelMinutes: z.number().int().min(0).max(1439),
  locked: z.boolean(),
  notes: z.string().max(600),
});
const expense = z.object({
  label: z.string().trim().min(1).max(120),
  amount: z.number().int().min(0).max(1e11),
  scope: z.enum(["person", "group"]),
  estimated: z.boolean(),
});
export const plan = request
  .safeExtend({
    days: z.array(z.array(activity).max(20)).min(1).max(31),
    expenses: z.array(expense).max(100),
    sources: z.array(z.uuid()).max(8),
  })
  .refine(
    (p) => p.days.length === dayCount(p),
    "Day count does not match dates",
  );
export type Plan = z.output<typeof plan>;
export type Inputs = z.output<typeof request>;
export function makeDay(t: Inputs, i: number, ideas: string[] = []) {
  const count = { Relaxed: 2, Balanced: 3, Packed: 4 }[t.pace];
  const interests = t.interests
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const options = [
    ...ideas,
    ...interests,
    "Local walk",
    "Regional food",
    "Explore the old town",
  ];
  return Array.from({ length: count }, (_, j) => {
    const title =
      i === 0 && j === 0
        ? t.origin + " → " + t.destination
        : i === dayCount(t) - 1 && j === count - 1
          ? t.destination + " → " + t.origin
          : options[(i * count + j - 1) % options.length];
    const clock = (hour: number) => String(hour).padStart(2, "0") + ":00";
    return {
      title: title.slice(0, 200),
      start: clock(8 + j * 4),
      end: clock(10 + j * 4),
      travelMinutes: j ? 30 : 0,
      locked: false,
      notes: "",
    };
  });
}
export function generate(
  input: Inputs,
  ideas: string[] = [],
  sources: string[] = [],
): Plan {
  return plan.parse({
    ...input,
    days: Array.from({ length: dayCount(input) }, (_, i) =>
      makeDay(input, i, ideas),
    ),
    expenses: [],
    sources,
  });
}
function minutes(clock: string) {
  const [h, m] = clock.split(":").map(Number);
  return h * 60 + m;
}
export function validate(p: Plan) {
  const issues: string[] = [];
  p.days.forEach((activities, i) => {
    let last = 0;
    for (const a of activities) {
      if (
        minutes(a.end) <= minutes(a.start) ||
        minutes(a.start) < last + a.travelMinutes
      )
        issues.push(
          "Day " + (i + 1) + ": check times and transfers for " + a.title,
        );
      last = minutes(a.end);
    }
  });
  const subtotal = p.expenses.reduce(
    (s, e) => s + e.amount * (e.scope === "person" ? p.people : 1),
    0,
  );
  const reserve = Math.round((subtotal * p.reserve) / 100);
  const total = subtotal + reserve;
  const remaining = p.budget * (p.scope === "person" ? p.people : 1) - total;
  if (remaining < 0)
    issues.push(
      "Over budget by " + p.currency + " " + (-remaining / 100).toFixed(2),
    );
  if (!p.expenses.length)
    issues.push("Add transport, meals and accommodation to estimate costs.");
  return {
    issues,
    total,
    remaining,
    reserve,
    subtotal,
    perPerson: Math.ceil(total / p.people),
  };
}
