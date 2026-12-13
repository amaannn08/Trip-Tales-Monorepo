import { admin, ApiError } from "@/shared/admin";
import { checked } from "../community";
import { plan, request, generate, validate, type Plan } from "./engine";
import { search } from "../search";
import { z } from "zod";
export async function access(uid: string, id: string) {
  const db = admin();
  const row = await checked(
    db
      .from("itineraries")
      .select("*")
      .eq("id", z.uuid().parse(id))
      .maybeSingle(),
  );
  if (!row) throw new ApiError("Plan unavailable", 404);
  const role =
    row.owner_id === uid
      ? "owner"
      : (
          await checked(
            db
              .from("itinerary_members")
              .select("role")
              .match({ itinerary_id: id, user_id: uid })
              .maybeSingle(),
          )
        )?.role;
  if (!role) throw new ApiError("Plan unavailable", 404);
  return {
    plan: plan.parse(row.plan),
    version: row.version,
    role,
    id,
    share_id: role === "owner" ? row.share_id : null,
  };
}
export async function suggest(input: unknown) {
  const t = request.parse(input);
  const result = await search(
    new URLSearchParams({ q: t.destination, limit: "8" }),
  );
  const relevant = result.items.filter((item) =>
    item.destination.toLowerCase().includes(t.destination.toLowerCase()),
  );
  return generate(
    t,
    relevant.flatMap(
      (item) =>
        item.recommendations
          ?.split(/[.\n]/)
          .map((s) => s.trim())
          .filter(Boolean) ?? [],
    ),
    relevant.map((item) => item.id),
  );
}
export async function plans(
  uid: string,
  method: string,
  id: string,
  action: string,
  b: Record<string, unknown>,
) {
  const db = admin();
  if (!id && method === "GET") {
    const memberships = await checked(
      db.from("itinerary_members").select("itinerary_id").eq("user_id", uid),
    );
    const list = db
      .from("itineraries")
      .select("id,plan,version,updated_at")
      .order("updated_at", { ascending: false });
    return checked(
      memberships?.length
        ? list.or(
            "owner_id.eq." +
              uid +
              ",id.in.(" +
              memberships.map((m) => m.itinerary_id).join(",") +
              ")",
          )
        : list.eq("owner_id", uid),
    );
  }
  if (method === "POST" && id === "generate") return suggest(b);
  if (method === "POST" && !id) {
    const value = plan.parse(b.plan);
    const created = await checked(
      db
        .from("itineraries")
        .insert({ owner_id: uid, plan: value })
        .select("id")
        .single(),
    );
    return access(uid, created!.id);
  }
  const row = await access(uid, id);
  if (method === "GET" && action === "history")
    return checked(
      db
        .from("itinerary_versions")
        .select("version,plan")
        .eq("itinerary_id", id)
        .order("version", { ascending: false })
        .limit(30),
    );
  if (method === "GET") return row;
  if (row.role === "viewer") throw new ApiError("Read-only plan", 403);
  if (method === "PATCH") {
    const value: Plan = plan.parse(b.plan);
    const updated = await checked(
      db
        .from("itineraries")
        .update({ plan: value })
        .match({ id, version: z.number().int().parse(b.version) })
        .select("version")
        .maybeSingle(),
    );
    if (!updated)
      throw new ApiError(
        "Another traveller edited this plan. Reopen it to review their changes.",
        409,
      );
    return {
      ...row,
      version: updated.version,
      plan: value,
      summary: validate(value),
    };
  }
  if (row.role !== "owner") throw new ApiError("Owner access required", 403);
  if (action === "share") {
    const share_id = method === "DELETE" ? null : crypto.randomUUID();
    await checked(db.from("itineraries").update({ share_id }).eq("id", id));
    return { share_id };
  }
  if (action === "invite") {
    const person = await checked(
      db
        .from("profiles")
        .select("id")
        .eq("username", z.string().parse(b.username).toLowerCase())
        .maybeSingle(),
    );
    if (!person || person.id === uid)
      throw new ApiError("Choose another traveller.");
    const target = { itinerary_id: id, user_id: person.id };
    if (method === "DELETE")
      return checked(db.from("itinerary_members").delete().match(target));
    await checked(
      db.from("itinerary_members").upsert({
        ...target,
        role: z.enum(["viewer", "editor"]).parse(b.role),
      }),
    );
    await db.from("notifications").insert({
      user_id: person.id,
      message: "You were invited to a trip",
      href: "/plan",
    });
    return {};
  }
  if (method === "DELETE")
    return checked(
      db.from("itineraries").delete().match({ id, owner_id: uid }),
    );
  throw new ApiError("Unknown action");
}
