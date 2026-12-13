if (!process.env.NEXT_PUBLIC_SUPABASE_URL) process.loadEnvFile(".env.local");
if (
  !/^http:\/\/(localhost|127\.0\.0\.1):54321\/?$/.test(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  )
)
  throw Error("Use local Supabase for browser tests");
import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  use: {
    baseURL: "http://localhost:3000",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "pnpm exec next start",
    url: "http://localhost:3000/login",
    timeout: 60000,
  },
});
