"use server";
import { cookies } from "next/headers";
import { destination } from "./return";
import { redirect } from "next/navigation";
import { client } from "@/shared/server";
import { config } from "@/shared/config";
import { emailSchema, codeSchema } from "./schema";
export async function emailLogin(address: string, code?: string) {
  const email = emailSchema.safeParse(address);
  if (!email.success) return "Enter a valid email address.";
  if (code !== undefined && !codeSchema.safeParse(code).success)
    return "Enter all six digits.";
  const { origin } = config();
  const { auth } = await client(true);
  const { error } =
    code === undefined
      ? await auth.signInWithOtp({
          email: email.data,
          options: {
            shouldCreateUser: true,
            emailRedirectTo: origin + "/auth/callback",
          },
        })
      : await auth.verifyOtp({ email: email.data, token: code, type: "email" });
  if (error?.status === 429)
    return "Too many attempts. Wait a minute and try again.";
  if (
    error &&
    code !== undefined &&
    [400, 403, 422].includes(error.status ?? 0)
  )
    return "Invalid or expired code. Check your inbox or request a new code.";
  if (error) return "We couldn’t complete that request. Please try again.";
  return null;
}
export async function googleLogin(next: string) {
  const { google, origin } = config();
  if (google !== "true") redirect("/login");
  (await cookies()).set("trip-return", destination(next), {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https:"),
    path: "/auth/callback",
    maxAge: 600,
  });
  const { data, error } = await (
    await client(true)
  ).auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: origin + "/auth/callback",
    },
  });
  if (error || !data.url) redirect("/login?error=google");
  redirect(data.url);
}
export async function signOut() {
  const { error } = await (await client(true)).auth.signOut({ scope: "local" });
  redirect(error ? "/account?error=logout" : "/login");
}
