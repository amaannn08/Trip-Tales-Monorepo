import { test, expect } from "@playwright/test";
test("protected routes and interrupted OAuth", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/auth/callback?error=access_denied");
  await expect(page.locator("main [role=alert]")).toContainText("interrupted");
});
test("sign up, reload, sign out and reject a used code", async ({
  page,
  request,
}) => {
  const email = crypto.randomUUID() + "@example.com";
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByText("Continue with email").click();
  const otp = page.getByLabel("Verification code");
  await expect(otp).toBeVisible();
  await expect(page.getByText(/Resend code/)).toBeDisabled();
  const inbox = "http://127.0.0.1:54324/api/v1";
  let id = "";
  await expect
    .poll(async () => {
      const result = await request.get(inbox + "/search?query=to:" + email);
      id = (await result.json()).messages[0]?.ID;
      return Boolean(id);
    })
    .toBe(true);
  const message = await (await request.get(inbox + "/message/" + id)).json();
  const code = message.HTML.match(/<strong>(\d{6})<\/strong>/)[1];
  await otp.fill(code === "000000" ? "111111" : "000000");
  await page.getByText("Verify code").click();
  await expect(page.locator("main [role=alert]")).toContainText("Invalid");
  await otp.fill(code);
  await page.getByText("Verify code").click();
  await expect(page).toHaveURL("http://localhost:3000/");
  await page.reload();
  await page.getByText("Account", { exact: true }).click();
  await expect(page.getByText(email)).toBeVisible();
  await page.getByText("Sign out").click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);
  const replay = await request.post("http://127.0.0.1:54321/auth/v1/verify", {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
    data: { type: "email", email, token: code },
  });
  expect((await replay.json()).error_code).toBe("otp_expired");
});
