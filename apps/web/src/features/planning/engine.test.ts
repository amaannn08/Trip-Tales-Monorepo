import { it, expect } from "vitest";
import { generate, request, validate } from "./engine";
import { validLink } from "../travel";
const data = {
  origin: "Delhi",
  destination: "Manali",
  start: "2027-01-01",
  end: "2027-01-05",
  people: 4,
  budget: 1200000,
  scope: "person",
  pace: "Balanced",
  interests: "Hiking",
};
it("counts both travel dates and adds a reserve once", () => {
  const p = generate(request.parse(data));
  expect(p.days).toHaveLength(5);
  p.expenses = [
    { label: "Hotel", amount: 1600000, scope: "group", estimated: true },
    { label: "Food", amount: 250000, scope: "person", estimated: true },
  ];
  expect(validate(p)).toMatchObject({
    subtotal: 2600000,
    total: 2860000,
    perPerson: 715000,
    remaining: 1940000,
    issues: [],
  });
});
it("flags overlapping days, budget shortfalls and tight transfers", () => {
  expect(request.safeParse({ ...data, start: "2027-02-01" }).success).toBe(
    false,
  );
  const p = generate(request.parse({ ...data, budget: 100 }));
  p.days[1][1].start = "10:01";
  p.expenses.push({
    label: "Train",
    amount: 20000,
    scope: "group",
    estimated: true,
  });
  expect(validate(p).issues).toHaveLength(2);
});
it("limits booking links to explicitly registered secure hosts", () => {
  expect(validLink("https://provider.test/hotel", ["provider.test"])).toBe(
    true,
  );
  expect(validLink("https://provider.test.bad.org", ["provider.test"])).toBe(
    false,
  );
  expect(validLink("http://provider.test", ["provider.test"])).toBe(false);
});
