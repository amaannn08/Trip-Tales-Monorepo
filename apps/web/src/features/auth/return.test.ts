import { it, expect } from "vitest";
import { destination } from "./return";
it("allows only supported internal destinations", () => {
  expect(destination("/posts/new")).toBe("/posts/new");
  expect(destination("//example.org")).toBe("/");
  expect(destination("/posts/new?next=bad")).toBe("/");
});
