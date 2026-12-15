import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

test("published Reddit reports appear in Stories and Explore with reply citations", async ({
  page,
}) => {
  const root = resolve(process.cwd(), "../..");
  execFileSync(
    process.execPath,
    [
      "scripts/reddit-stories/import.mjs",
      "scripts/reddit-stories/reviewed.json",
      "--only",
      "Spiti",
      "--apply",
    ],
    { cwd: root, stdio: "pipe" },
  );

  await page.goto("/");
  await expect(
    page.getByText("Via Reddit", { exact: true }).first(),
  ).toBeVisible();

  await page.goto("/explore?q=reckong+peo&destination=Spiti");
  const link = page.getByRole("link", {
    name: /A Spiti circuit via Reckong Peo, Nako and Manali/,
  });
  await expect(link).toBeVisible();
  await link.click();

  await expect(
    page.getByRole("link", { name: "Read the original Reddit thread" }),
  ).toHaveAttribute("href", /reddit\.com\/r\/[^/]+\/comments\/1gsm55l\//);
  await expect(
    page.getByText(/Another rider had recently done the circuit/),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Read reply 2 on Reddit" }),
  ).toHaveAttribute(
    "href",
    /reddit\.com\/r\/[^/]+\/comments\/1gsm55l\/comment\/lxh8dai\/$/,
  );
});
