import { z } from "zod";
export function config() {
  return z
    .object({
      url: z.url(),
      key: z.string().min(1),
      origin: z.url().transform((value) => new URL(value).origin),
      google: z.enum(["true", "false"]).default("false"),
    })
    .parse({
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      origin: process.env.NEXT_PUBLIC_APP_URL,
      google: process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED,
    });
}
