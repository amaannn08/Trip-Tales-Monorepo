import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockExchangeCodeForSession, mockVerifyOtp, mockClient } = vi.hoisted(
  () => {
    const mockExchangeCodeForSession = vi.fn();
    const mockVerifyOtp = vi.fn();
    const mockClient = vi.fn(async () => ({
      auth: {
        exchangeCodeForSession: mockExchangeCodeForSession,
        verifyOtp: mockVerifyOtp,
      },
    }));
    return { mockExchangeCodeForSession, mockVerifyOtp, mockClient };
  },
);

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ set: vi.fn(), get: vi.fn() })),
  headers: vi.fn(async () => new Headers()),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

vi.mock("@/shared/server", () => ({
  client: mockClient,
}));

import { GET } from "@/app/auth/callback/route";
import { callbackOrigin } from "./callback";

const originalEnv = { ...process.env };

beforeEach(() => {
  vi.clearAllMocks();
  process.env = {
    ...originalEnv,
    NEXT_PUBLIC_SUPABASE_URL: "https://xrlwcgovpvidunlgjpvn.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
    NEXT_PUBLIC_APP_URL: "https://trip-tales-liard.vercel.app",
  };
  delete process.env.VERCEL_ENV;
  delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  delete process.env.VERCEL_URL;
});

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("/auth/callback route", () => {
  it("exchanges OAuth/PKCE code and redirects to production origin with trip-return cookie", async () => {
    mockExchangeCodeForSession.mockResolvedValueOnce({ error: null });
    const request = new NextRequest(
      "http://localhost:3000/auth/callback?code=pkce-code-123",
      { headers: { cookie: "trip-return=/posts/new" } },
    );

    const response = await GET(request);

    expect(mockExchangeCodeForSession).toHaveBeenCalledWith("pkce-code-123");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://trip-tales-liard.vercel.app/posts/new",
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.cookies.get("trip-return")?.value).toBe("");
  });

  it("verifies token_hash and type for email verification links and uses next query fallback", async () => {
    mockVerifyOtp.mockResolvedValueOnce({ error: null });
    const request = new NextRequest(
      "https://trip-tales-liard.vercel.app/auth/callback?token_hash=hash-abc&type=signup&next=/account",
    );

    const response = await GET(request);

    expect(mockVerifyOtp).toHaveBeenCalledWith({
      token_hash: "hash-abc",
      type: "signup",
    });
    expect(response.headers.get("location")).toBe(
      "https://trip-tales-liard.vercel.app/account",
    );
  });

  it("supports magiclink token_hash verification and ignores unsafe next paths", async () => {
    mockVerifyOtp.mockResolvedValueOnce({ error: null });
    const request = new NextRequest(
      "https://trip-tales-liard.vercel.app/auth/callback?token_hash=hash-magic&type=magiclink&next=//evil.example",
    );

    const response = await GET(request);

    expect(mockVerifyOtp).toHaveBeenCalledWith({
      token_hash: "hash-magic",
      type: "magiclink",
    });
    expect(response.headers.get("location")).toBe(
      "https://trip-tales-liard.vercel.app/",
    );
  });

  it("rejects invalid OTP types and redirects to login error", async () => {
    const request = new NextRequest(
      "https://trip-tales-liard.vercel.app/auth/callback?token_hash=hash-abc&type=bogus",
    );

    const response = await GET(request);

    expect(mockVerifyOtp).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe(
      "https://trip-tales-liard.vercel.app/login?error=google",
    );
  });

  it("redirects to login error when callback fails or error param is present", async () => {
    const request = new NextRequest(
      "https://trip-tales-liard.vercel.app/auth/callback?error=access_denied",
    );

    const response = await GET(request);

    expect(mockExchangeCodeForSession).not.toHaveBeenCalled();
    expect(mockVerifyOtp).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe(
      "https://trip-tales-liard.vercel.app/login?error=google",
    );
  });

  it("never redirects to localhost in production even if request origin is localhost", () => {
    process.env.VERCEL_ENV = "production";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "trip-tales-liard.vercel.app";

    expect(callbackOrigin("http://localhost:3000")).toBe(
      "https://trip-tales-liard.vercel.app",
    );
  });
});
