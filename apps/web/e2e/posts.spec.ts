import { test, expect, type Page } from "@playwright/test";
async function login(page: Page) {
  const email = crypto.randomUUID() + "@example.com";
  await page.goto("/posts/new");
  await page.getByLabel("Email address").fill(email);
  await page.getByText("Continue with email").click();
  await expect(page.getByLabel("Verification code")).toBeVisible();
  const inbox = "http://127.0.0.1:54324/api/v1";
  let id = "";
  await expect
    .poll(async () => {
      const result = await page.request.get(
        inbox + "/search?query=to:" + email,
      );
      id = (await result.json()).messages[0]?.ID;
      return Boolean(id);
    })
    .toBe(true);
  const message = await (
    await page.request.get(inbox + "/message/" + id)
  ).json();
  await page
    .getByLabel("Verification code")
    .fill(message.HTML.match(/<strong>(\d{6})<\/strong>/)[1]);
  await page.getByText("Verify code").click();
  await expect(page).toHaveURL(/posts\/new$/);
}
test("private draft, photos, ownership, publishing and search", async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(90000);
  await login(page);
  const title = "Quiet paths in Jibhi " + Date.now();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Destination").fill("Jibhi");
  await page
    .getByLabel("Your experience")
    .fill("We walked through cedar forests along a beautiful stream.");
  await page.getByText("Trip details").click();
  await page.getByLabel("Budget per person").fill("12000");
  await page.getByText("Save draft").click();
  await expect(page.getByRole("status").first()).toHaveText("Draft saved.");
  const id = page.url().split("/").at(-2);
  const path = "/api/posts/" + id;
  expect((await request.get(path)).ok()).toBe(false);
  const other = await browser.newPage();
  await login(other);
  expect(
    (
      await other.request.patch(path, {
        data: { title: "Hacked", content_version: 1 },
      })
    ).status(),
  ).toBe(404);
  await other.close();
  await page.getByLabel(/Add photos/).setInputFiles("public/mountains.jpg");
  await expect(page.getByAltText("Photo 1")).toBeVisible({ timeout: 15000 });
  await page.getByText("Publish", { exact: true }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  const data = await (await request.get(path)).json();
  expect(data.post_media[0].url).toBeTruthy();
  expect((await request.get(data.post_media[0].url)).ok()).toBeTruthy();
  const find = async (q: string) =>
    (await (await request.get("/api/search?q=" + q)).json()).items.map(
      (item: { id: string }) => item.id,
    );
  if (process.env.EMBEDDING_URL) {
    await expect
      .poll(
        async () => {
          const result = await request.get("/api/search?q=forest%20trek");
          return (await result.json()).items.some(
            (item: { id: string }) => item.id === id,
          );
        },
        { timeout: 20000 },
      )
      .toBe(true);
  }
  expect(await find("Jibhi&maxBudget=13000")).toContain(id);
  expect(await find("Jibhi&maxBudget=10000")).not.toContain(id);
  expect(await find("Jibhii")).toContain(id);
  expect(await find("%22cedar%20forests%22")).toContain(id);
  expect(
    (await page.request.patch(path, { data: { content_version: 1 } })).status(),
  ).toBe(409);
  await page.getByText("Edit story").click();
  await page.getByText("Unpublish").click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  expect(await find("Jibhi")).not.toContain(id);
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByText("Delete", { exact: true }).click();
  await expect(page).toHaveURL(/my-posts$/);
});
