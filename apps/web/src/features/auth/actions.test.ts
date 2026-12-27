import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockSignInWithOtp, mockVerifyOtp, mockClient } = vi.hoisted(() => {
  const mockSignInWithOtp = vi.fn();
  const mockVerifyOtp = vi.fn();
  const mockClient = vi.fn(async () => ({
    auth: {
      signInWithOtp: mockSignInWithOtp,
      verifyOtp: mockVerifyOtp,
      signInWithOAuth: vi.fn(),
      signOut: vi.fn(),
    },
  }));
  return { mockSignInWithOtp, mockVerifyOtp, mockClient };
});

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

import { config, resolveAppOrigin } from "@/shared/config";
import { emailLogin } from "./actions";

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

describe("config origin resolution", () => {
  it("uses NEXT_PUBLIC_APP_URL when configured", () => {
    expect(config().origin).toBe("https://trip-tales-liard.vercel.app");
  });

  it("falls back to VERCEL_PROJECT_PRODUCTION_URL when NEXT_PUBLIC_APP_URL is unset", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "trip-tales-liard.vercel.app";
    expect(config().origin).toBe("https://trip-tales-liard.vercel.app");
  });

  it("never uses localhost in production when VERCEL_PROJECT_PRODUCTION_URL is available", () => {
    process.env.VERCEL_ENV = "production";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "trip-tales-liard.vercel.app";
    expect(config().origin).toBe("https://trip-tales-liard.vercel.app");
  });

  it("falls back to VERCEL_URL for preview deployments when NEXT_PUBLIC_APP_URL is unset", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "trip-tales-liard.vercel.app";
    process.env.VERCEL_URL = "trip-tales-git-auth.vercel.app";
    expect(resolveAppOrigin()).toBe("https://trip-tales-git-auth.vercel.app");
  });

  it("keeps localhost for local development", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    expect(config().origin).toBe("http://localhost:3000");
  });
});

describe("emailLogin", () => {
  it("passes production emailRedirectTo to signInWithOtp", async () => {
    mockSignInWithOtp.mockResolvedValueOnce({ error: null });

    const error = await emailLogin("traveler@example.com");

    expect(error).toBeNull();
    expect(mockClient).toHaveBeenCalledWith(true);
    expect(mockSignInWithOtp).toHaveBeenCalledWith({
      email: "traveler@example.com",
      options: {
        shouldCreateUser: true,
        emailRedirectTo: "https://trip-tales-liard.vercel.app/auth/callback",
      },
    });
  });

  it("uses VERCEL_PROJECT_PRODUCTION_URL fallback for emailRedirectTo", async () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    process.env.VERCEL_ENV = "production";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "trip-tales-liard.vercel.app";
    mockSignInWithOtp.mockResolvedValueOnce({ error: null });

    const error = await emailLogin("traveler@example.com");

    expect(error).toBeNull();
    expect(mockSignInWithOtp).toHaveBeenCalledWith({
      email: "traveler@example.com",
      options: {
        shouldCreateUser: true,
        emailRedirectTo: "https://trip-tales-liard.vercel.app/auth/callback",
      },
    });
  });

  it("verifies a 6-digit OTP code", async () => {
    mockVerifyOtp.mockResolvedValueOnce({ error: null });

    const error = await emailLogin("traveler@example.com", "012345");

    expect(error).toBeNull();
    expect(mockVerifyOtp).toHaveBeenCalledWith({
      email: "traveler@example.com",
      token: "012345",
      type: "email",
    });
  });
});
