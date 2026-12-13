import { destination } from "@/features/auth";
import { client } from "@/shared/server";
import { config } from "@/shared/config";
import { NextResponse, type NextRequest } from "next/server";
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const ok =
    code &&
    !(await (await client(true)).auth.exchangeCodeForSession(code)).error;
  const response = NextResponse.redirect(
    config().origin +
      (ok
        ? destination(request.cookies.get("trip-return")?.value)
        : "/login?error=google"),
    { headers: { "Cache-Control": "private, no-store" } },
  );
  response.cookies.set("trip-return", "", {
    path: "/auth/callback",
    maxAge: 0,
  });
  return response;
}
