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

test("Ask Trip Tales links to relevant Reddit travel reports", async ({
  page,
}) => {
  test.setTimeout(90000);
  await login(page);
  await page.goto("/ask");
  await expect(
    page.getByRole("heading", { name: "Ask Trip Tales" }),
  ).toBeVisible();

  const questions = [
    {
      question:
        "Darjeeling shared taxi from NJP to Siliguri: what was the fare?",
      title: "Shared taxis via NJP and Siliguri",
      postId: "1kdurha",
    },
    {
      question:
        "Goa bus route from Candolim to Palolem via Panjim and Canacona",
      title: "Candolim to Palolem via Panjim and Canacona",
      postId: "1wqoppz",
    },
    {
      question:
        "Meghalaya David Scott Trail guide cost at Mawphlang Sacred Forest",
      title: "Mawphlang Sacred Forest and David Scott Trail",
      postId: "1obb6fl",
    },
  ];

  for (const { question, title, postId } of questions) {
    await page.locator('textarea[name="message"]').fill(question);
    await page.getByRole("button", { name: "Send", exact: true }).click();
    const citation = page.getByRole("link", {
      name: new RegExp(title + " · Reddit"),
    });
    await expect(citation).toHaveAttribute(
      "href",
      new RegExp(
        `^https://www\\.reddit\\.com/r/[^/]+/comments/${postId}/[^/?#]+/$`,
      ),
      { timeout: 20000 },
    );
    await expect(citation).toHaveAttribute("target", "_blank");
  }
});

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
  const id = page.url().split("/").at(-2)!;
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

  await page.getByLabel(/Add photos/).setInputFiles("public/mountains.jpg");
  await expect(page.getByAltText("Photo 1")).toBeVisible({ timeout: 15000 });
  await page.getByText("Publish", { exact: true }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  const data = await (await request.get(path)).json();
  expect(data.post_media[0].url).toBeTruthy();
  expect((await request.get(data.post_media[0].url)).ok()).toBeTruthy();
  const social = "/api/v1/posts/" + id;
  expect(
    (await page.request.put(social + "/vote", { data: { value: 1 } })).status(),
  ).toBe(400);
  for (const value of [1, -1, 1])
    expect(
      (await other.request.put(social + "/vote", { data: { value } })).ok(),
    ).toBeTruthy();
  expect(
    (
      await other.request.put(social + "/save", {
        data: { collection: "Holiday" },
      })
    ).ok(),
  ).toBeTruthy();
  const reply = await other.request.post(social + "/comments", {
    data: { body: "How was the route?" },
  });
  expect(reply.ok()).toBeTruthy();
  expect(
    (
      await page.request.post(social + "/comments", {
        data: {
          body: "Great mountain views!",
          parent_id: (await reply.json()).id,
        },
      })
    ).ok(),
  ).toBeTruthy();
  expect((await (await request.get(social + "/comments")).json()).length).toBe(
    2,
  );
  expect(
    (await (await other.request.get("/api/v1/activity?id=" + id)).json())[id],
  ).toMatchObject({ score: 1, vote: 1, comments: 2, collection: "Holiday" });
  expect(
    (
      await other.request.put(social + "/moderate", {
        data: { decision: "remove" },
      })
    ).status(),
  ).toBe(403);
  await other.goto("/saved");
  await expect(other.getByText(title)).toBeVisible();
  await other.close();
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
test("profiles, community membership, private plans, collaboration, travel and chat", async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(90000);
  await login(page);
  const other = await browser.newPage();
  await login(other);
  const username = "member" + Date.now();
  const root = "/api/v1/";
  const profile = {
    username,
    display_name: "Riya",
    interests: ["tea"],
    language: "English",
    currency: "INR",
    city: "Pune",
    notifications: true,
    personalized: true,
  };
  expect(
    (await other.request.patch(root + "me/profile", { data: profile })).ok(),
  ).toBeTruthy();
  const group = await page.request.post(root + "communities", {
    data: {
      name: "Trips" + Date.now(),
      description: "Locals and visitors",
      rules: "Be kind",
      restricted: true,
    },
  });
  expect(group.ok()).toBeTruthy();
  const { community } = await group.json();
  await page.goto("/explore?q=" + username);
  await expect(page.getByRole("link", { name: "@" + username })).toBeVisible();
  await page.goto("/explore?q=" + community);
  await expect(
    page.locator(`section a[href="/t/${community}"]`).first(),
  ).toBeVisible();
  expect(
    (
      await other.request.put(
        root + "communities/" + community + "/membership",
        { data: {} },
      )
    ).ok(),
  ).toBeTruthy();
  const input = {
    origin: "Delhi",
    destination: "Shimla",
    start: "2027-10-01",
    end: "2027-10-03",
    people: 2,
    budget: 2000000,
    scope: "group",
    pace: "Balanced",
    interests: "walking",
  };
  const plans = root + "itineraries";
  const plan = await (
    await page.request.post(plans + "/generate", { data: input })
  ).json();
  expect(plan.days).toHaveLength(3);
  const saved = await (
    await page.request.post(plans, { data: { plan } })
  ).json();
  const path = plans + "/" + saved.id;
  expect((await other.request.get(path)).status()).toBe(404);
  expect(
    (
      await page.request.post(path + "/invite", {
        data: { username, role: "editor" },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (await other.request.patch(path, { data: { plan, version: 1 } })).ok(),
  ).toBeTruthy();
  expect(
    (await page.request.patch(path, { data: { plan, version: 1 } })).status(),
  ).toBe(409);
  const share = await (
    await page.request.post(path + "/share", { data: {} })
  ).json();
  expect((await request.get("/shared/" + share.share_id)).ok()).toBeTruthy();
  expect(
    (await page.request.delete(path + "/share", { data: {} })).ok(),
  ).toBeTruthy();
  await page.goto("/plan");
  await page.getByRole("button", { name: /Shimla/ }).click();
  await expect(page.getByText("Day 1", { exact: false }).first()).toBeVisible();
  expect((await page.request.delete(path, { data: {} })).ok()).toBeTruthy();
  const providers = await page.request.post(root + "travel/hotels/search", {
    data: input,
  });
  expect((await providers.json()).link).toContain("makemytrip");
  const room = await (
    await page.request.post(root + "conversations", {
      data: { title: "Weekend" },
    })
  ).json();
  const message = await page.request.post(
    root + "conversations/" + room.id + "/messages",
    { data: { message: "Meghalaya mein Cherrapunji waterfalls kahan hain?" } },
  );
  expect(message.ok()).toBeTruthy();
  const answer = await message.json();
  expect(answer.role).toBe("assistant");
  expect(answer.sources.stories).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        title: expect.stringContaining("Nohkalikai Falls"),
        url: expect.stringContaining("meghalayatourism.in/"),
      }),
    ]),
  );
  expect(
    answer.sources.stories
      .map((source: { title: string }) => source.title)
      .join(" "),
  ).not.toContain("Tiger Hill");
  expect(
    (await other.request.get(root + "conversations/" + room.id)).ok(),
  ).toBeFalsy();
  await other.close();
});
