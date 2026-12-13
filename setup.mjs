import { execFileSync } from "node:child_process";
import { readFileSync, appendFileSync, existsSync } from "node:fs";
const data = JSON.parse(
  execFileSync("supabase", ["status", "-o", "json"], { encoding: "utf8" }),
);
const file = "apps/web/.env.local";
const current = existsSync(file) ? readFileSync(file, "utf8") : "";
const values = {
  NEXT_PUBLIC_SUPABASE_URL: data.API_URL,
  SUPABASE_SERVICE_ROLE_KEY: data.SERVICE_ROLE_KEY,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: data.PUBLISHABLE_KEY || data.ANON_KEY,
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  NEXT_PUBLIC_GOOGLE_AUTH_ENABLED: "false",
};
for (const [key, value] of Object.entries(values)) {
  if (!value) throw Error("Missing local setting " + key);
  if (!new RegExp("^\\s*" + key + "\\s*=", "m").test(current))
    appendFileSync(file, "\n" + key + "=" + value + "\n", { mode: 0o600 });
}
