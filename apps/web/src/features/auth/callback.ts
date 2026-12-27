import type { EmailOtpType } from "@supabase/supabase-js";
import { config } from "@/shared/config";
import { client } from "@/shared/server";
import { destination } from "./return";

const EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function isLocalhostOrigin(value: string) {
  try {
    const { hostname } = new URL(value);
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

/**
 * Resolves a safe redirect origin for auth callbacks, ensuring production
 * never redirects back to localhost even behind local proxies.
 */
export function callbackOrigin(requestOrigin?: string) {
  const configured = config().origin;
  if (!requestOrigin) return configured;
  try {
    const parsed = new URL(requestOrigin);
    if (parsed.origin === configured) return configured;
    const isProd = process.env.VERCEL_ENV === "production";
    if (isProd && isLocalhostOrigin(parsed.origin)) return configured;
    const vercelHost = process.env.VERCEL_URL?.trim();
    if (
      vercelHost &&
      parsed.protocol === "https:" &&
      parsed.host === vercelHost
    ) {
      return parsed.origin;
    }
  } catch {
    return configured;
  }
  return configured;
}

export async function completeAuthCallback({
  code,
  tokenHash,
  type,
  errorParam,
  cookieNext,
  queryNext,
  requestOrigin,
}: {
  code?: string | null;
  tokenHash?: string | null;
  type?: string | null;
  errorParam?: string | null;
  cookieNext?: string | null;
  queryNext?: string | null;
  requestOrigin?: string;
}) {
  let ok = false;
  if (!errorParam) {
    if (code) {
      const { error } = await (
        await client(true)
      ).auth.exchangeCodeForSession(code);
      ok = !error;
    } else if (
      tokenHash &&
      type &&
      EMAIL_OTP_TYPES.has(type as EmailOtpType)
    ) {
      const { error } = await (await client(true)).auth.verifyOtp({
        token_hash: tokenHash,
        type: type as EmailOtpType,
      });
      ok = !error;
    }
  }

  const origin = callbackOrigin(requestOrigin);
  const next = destination(cookieNext || queryNext);
  return origin + (ok ? next : "/login?error=google");
}
