import { z } from "zod";

function isLocalhost(value: string) {
  try {
    const { hostname } = new URL(value);
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

function normalizeUrl(value?: string) {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function resolveAppOrigin() {
  const explicit = normalizeUrl(process.env.NEXT_PUBLIC_APP_URL);
  const isProd = process.env.VERCEL_ENV === "production";
  if (explicit && !(isProd && isLocalhost(explicit))) {
    return explicit;
  }
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL) {
    return normalizeUrl(process.env.VERCEL_URL);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return normalizeUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  }
  if (process.env.VERCEL_URL) {
    return normalizeUrl(process.env.VERCEL_URL);
  }
  return explicit;
}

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
      origin: resolveAppOrigin(),
      google: process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED,
    });
}
