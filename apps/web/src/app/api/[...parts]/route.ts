import { plans } from "@/features/planning";
import { chat, streamChat } from "@/features/assistant";
import { weather, compare, locations, route } from "@/features/travel";
import {
  createAgent,
  createInquiry,
  createPackage,
  getPackage,
  listAgents,
  listHubs,
  listUserInquiries,
  searchPackages,
} from "@/features/agents";
import {
  social,
  directory,
  discussion,
  feed,
  activity,
} from "@/features/community";
import { after } from "next/server";
import { currentUser } from "@/features/auth";
import { stories, save } from "@/features/posts";
import { search, runJobs } from "@/features/search";
import { media } from "@/features/media";
import { admin, ApiError } from "@/shared/admin";
import { config } from "@/shared/config";
import { z } from "zod";
import type { NextRequest } from "next/server";
export const maxDuration = 60;
async function dispatch(request: NextRequest, parts: string[]) {
  const { method, nextUrl } = request;
  if (parts[0] === "v1") parts = parts.slice(1);
  const [resource, id, operation, photo] = parts;
  if (
    method === "GET" &&
    ["feed", "communities", "discussion", "activity", "users"].includes(
      resource,
    )
  ) {
    const viewer = (await currentUser())?.id;
    if (resource === "feed") return feed(viewer, nextUrl.searchParams);
    if (resource === "communities") return directory(viewer);
    if (resource === "activity")
      return activity(
        viewer,
        z.array(z.uuid()).max(50).parse(nextUrl.searchParams.getAll("id")),
      );
    if (resource === "users")
      return (
        await admin()
          .from("profiles")
          .select("id,username,display_name,bio,avatar_url")
          .eq("username", id)
          .maybeSingle()
      ).data;
    return discussion(id, viewer);
  }
  if (method === "GET" && resource === "posts" && operation === "comments")
    return discussion(id, (await currentUser())?.id);

  if (
    resource === "jobs" &&
    parts.length === 1 &&
    ["GET", "POST"].includes(method)
  ) {
    if (
      !process.env.CRON_SECRET ||
      request.headers.get("Authorization") !==
        "Bearer " + process.env.CRON_SECRET
    )
      throw new ApiError("Unauthorized", 401);
    let count = 0;
    const start = Date.now();
    while (
      count < 10 &&
      Date.now() - start < 10000 &&
      (await runJobs()).indexed
    )
      count++;
    return { indexed: count };
  }
  if (
    method === "GET" &&
    parts.length === 1 &&
    (resource === "search" || resource === "posts")
  )
    return search(nextUrl.searchParams);
  if (resource === "posts" && method === "GET" && parts.length === 2) {
    const story = z.uuid().parse(id);
    const item = (await stories([story]))[0];
    if (item) return item;
  }
  if (method === "GET" && resource === "destinations")
    return locations(nextUrl.searchParams.get("q"));
  if (method === "GET" && resource === "travel" && id === "weather")
    return weather(nextUrl.searchParams.get("place"));
  if (method === "GET" && resource === "packages" && parts.length === 1)
    return { items: await searchPackages(nextUrl.searchParams) };
  if (method === "GET" && resource === "packages" && parts.length === 2) {
    const pkg = await getPackage(id);
    if (!pkg) throw new ApiError("Package not found.", 404);
    return pkg;
  }
  if (method === "GET" && resource === "agents" && parts.length === 1)
    return { items: await listAgents() };
  if (method === "GET" && resource === "hubs" && parts.length === 1)
    return { items: await listHubs(nextUrl.searchParams.get("q")) };
  const user = await currentUser();
  if (!user) throw new ApiError("Sign in to continue.", 401);
  if (parts.join("/") === "me/posts" && method === "GET")
    return { items: await stories(undefined, user.id) };
  if (method === "GET" && resource === "inquiries" && parts.length === 1)
    return { items: await listUserInquiries(user.id) };

  if (
    method !== "GET" &&
    request.headers.get("origin") &&
    request.headers.get("origin") !== config().origin
  )
    throw new ApiError("Invalid origin", 403);
  const body =
    method === "GET"
      ? {}
      : z
          .record(z.string(), z.unknown())
          .parse(await request.json().catch(() => null));
  if (
    resource === "conversations" &&
    method === "POST" &&
    id &&
    operation !== "feedback" &&
    nextUrl.searchParams.get("stream") === "1"
  ) {
    return streamChat(user.id, id, body, request.signal);
  }
  if (resource === "conversations")
    return (
      (await chat(user.id, method, id, operation, body, request.signal)) ?? {}
    );
  if (resource === "itineraries")
    return (await plans(user.id, method, id, operation, body)) ?? {};
  if (resource === "travel" && method === "POST")
    return id === "routes"
      ? route(body.origin, body.destination)
      : compare(id, body);
  if (method === "POST" && resource === "inquiries" && parts.length === 1)
    return createInquiry(user.id, body);
  if (method === "POST" && resource === "agents" && parts.length === 1)
    return createAgent(user.id, body);
  if (method === "POST" && resource === "packages" && parts.length === 1)
    return createPackage(user.id, body);
  if (
    resource !== "posts" ||
    ["vote", "comments", "save", "report", "moderate", "poll"].includes(
      operation,
    )
  ) {
    if (method === "GET") throw new ApiError("Unknown route", 404);
    return (await social(parts, method, user.id, body)) ?? {};
  }
  if (!id && method === "POST")
    return save(
      user.id,
      undefined,
      { title: "", description: "", destination: "", ...body },
      0,
    );
  const story = z.uuid().parse(id);
  const db = admin();
  const { data: owned, error } = await db
    .from("posts")
    .select("*")
    .eq("id", story)
    .eq("author_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!owned) throw new ApiError("Post unavailable", 404);
  if (operation === "media") return media(user.id, story, method, body, photo);
  if (method === "GET" && !operation)
    return (await stories([story], user.id))[0];
  const version = z.number().int().positive().parse(body.content_version);
  if (method === "DELETE" && !operation) {
    const result = await db
      .from("posts")
      .delete()
      .eq("id", story)
      .eq("author_id", user.id)
      .eq("content_version", version)
      .select("id")
      .maybeSingle();
    if (result.error) throw result.error;
    if (!result.data) throw new ApiError("Reload before deleting.", 409);
    return {};
  }
  if (!operation && method === "PATCH")
    return save(user.id, story, { ...owned, ...body }, version, owned.status);
  if (method === "POST" && ["publish", "unpublish"].includes(operation))
    return save(
      user.id,
      story,
      { ...owned, ...body },
      version,
      operation === "publish" ? "published" : "draft",
    );
  throw new ApiError("Unsupported operation", 405);
}
async function handler(
  req: NextRequest,
  ctx: { params: Promise<{ parts: string[] }> },
) {
  try {
    const { parts } = await ctx.params;
    const data = await dispatch(req, parts);
    if (data instanceof Response) return data;
    if (
      parts.includes("posts") &&
      (parts.includes("publish") ||
        req.method === "DELETE" ||
        req.method === "PATCH")
    ) {
      after(async () => {
        try {
          await runJobs();
        } catch {
          console.warn("Trip indexing deferred for retry");
        }
      });
    }
    return Response.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    if (e instanceof z.ZodError)
      return Response.json(
        { error: e.issues[0].path.join(" ") + " " + e.issues[0].message },
        { status: 400 },
      );
    if (e instanceof ApiError)
      return Response.json({ error: e.message }, { status: e.status });
    return Response.json(
      { error: "Request failed. Please retry." },
      { status: 500 },
    );
  }
}
export {
  handler as PUT,
  handler as GET,
  handler as POST,
  handler as PATCH,
  handler as DELETE,
};
