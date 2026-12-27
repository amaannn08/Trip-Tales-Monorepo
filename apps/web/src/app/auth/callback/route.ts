import { completeAuthCallback } from "@/features/auth";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const redirectUrl = await completeAuthCallback({
    code: searchParams.get("code"),
    tokenHash: searchParams.get("token_hash"),
    type: searchParams.get("type"),
    errorParam: searchParams.get("error"),
    cookieNext: request.cookies.get("trip-return")?.value,
    queryNext: searchParams.get("next"),
    requestOrigin: origin,
  });
  const response = NextResponse.redirect(redirectUrl, {
    headers: { "Cache-Control": "private, no-store" },
  });
  response.cookies.set("trip-return", "", {
    path: "/auth/callback",
    maxAge: 0,
  });
  return response;
}
