import { createClient } from "@supabase/supabase-js";
import { config } from "./config";
export function admin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw Error("Missing Supabase server key");
  return createClient(config().url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
