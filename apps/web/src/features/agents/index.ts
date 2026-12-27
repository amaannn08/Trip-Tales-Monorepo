import { admin, ApiError } from "@/shared/admin";
import type { Database, Json } from "@/shared/database";
import { z } from "zod";
import {
  createAgentSchema,
  createInquirySchema,
  createPackageSchema,
  packageSearchSchema,
  type AgentPackageWithAgent,
  type CreateAgentInput,
  type CreateInquiryInput,
  type CreatePackageInput,
  type DestinationHub,
  type HubTransportStop,
  type InquiryStatus,
  type ItineraryDay,
  type PackageInquiry,
  type PackageInquiryWithDetails,
  type PackageSearchFilters,
  type PackageSearchInput,
  type PriceScope,
  type TravelAgent,
} from "./schema";

export * from "./schema";

type AgentRow = Database["public"]["Tables"]["travel_agents"]["Row"];
type PackageRow = Database["public"]["Tables"]["agent_packages"]["Row"];
type InquiryRow = Database["public"]["Tables"]["package_inquiries"]["Row"];
type HubRow = Database["public"]["Tables"]["destination_hubs"]["Row"];

function single<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function dbError(error: { code?: string; message?: string }, fallback: string) {
  if (error.code === "23505") {
    return new ApiError("That slug is already in use.", 409);
  }
  return new ApiError(fallback, 500);
}

function parseItinerary(value: Json): ItineraryDay[] {
  if (!Array.isArray(value)) return [];
  const days: ItineraryDay[] = [];
  for (const item of value) {
    if (
      item &&
      typeof item === "object" &&
      !Array.isArray(item) &&
      typeof item.title === "string" &&
      typeof item.details === "string"
    ) {
      days.push({
        day: Number(item.day) || days.length + 1,
        title: item.title,
        details: item.details,
      });
    }
  }
  return days;
}

function parseStops(value: Json): HubTransportStop[] {
  if (!Array.isArray(value)) return [];
  const stops: HubTransportStop[] = [];
  for (const item of value) {
    if (
      item &&
      typeof item === "object" &&
      !Array.isArray(item) &&
      typeof item.code === "string" &&
      typeof item.name === "string"
    ) {
      stops.push({
        code: item.code,
        name: item.name,
        distanceKm: Number(item.distanceKm) || 0,
        driveMinutes: Number(item.driveMinutes) || 0,
      });
    }
  }
  return stops;
}

function mapAgent(row: AgentRow): TravelAgent {
  return {
    id: row.id,
    ownerUserId: row.owner_user_id,
    name: row.name,
    slug: row.slug,
    city: row.city,
    statesCovered: row.states_covered ?? [],
    verified: row.verified,
    whatsapp: row.whatsapp,
    email: row.email,
    website: row.website,
    bio: row.bio,
    ratingAvg: Number(row.rating_avg),
    active: row.active,
    createdAt: row.created_at,
  };
}

function mapPackageWithAgent(
  row: PackageRow & { travel_agents: AgentRow | AgentRow[] | null },
): AgentPackageWithAgent {
  const agentRow = single(row.travel_agents);
  if (!agentRow) {
    throw new ApiError("Package agent record missing.", 500);
  }
  return {
    id: row.id,
    agentId: row.agent_id,
    title: row.title,
    slug: row.slug,
    destination: row.destination,
    states: row.states ?? [],
    durationDays: row.duration_days,
    durationNights: row.duration_nights,
    priceInrMinor: row.price_inr_minor,
    priceInr: Math.round(row.price_inr_minor / 100),
    priceScope: (row.price_scope as PriceScope) || "person",
    minPax: row.min_pax,
    maxPax: row.max_pax,
    inclusions: row.inclusions ?? [],
    exclusions: row.exclusions ?? [],
    highlights: row.highlights ?? [],
    itinerarySummary: parseItinerary(row.itinerary_summary),
    bestMonths: row.best_months ?? [],
    customizable: row.customizable,
    active: row.active,
    createdAt: row.created_at,
    agent: mapAgent(agentRow),
  };
}

function mapInquiry(row: InquiryRow): PackageInquiry {
  return {
    id: row.id,
    packageId: row.package_id,
    agentId: row.agent_id,
    userId: row.user_id,
    originCity: row.origin_city,
    travelStart: row.travel_start,
    pax: row.pax,
    budgetInrMinor: row.budget_inr_minor,
    budgetInr:
      row.budget_inr_minor !== null
        ? Math.round(row.budget_inr_minor / 100)
        : null,
    notes: row.notes,
    conversationId: row.conversation_id,
    status: (row.status as InquiryStatus) || "new",
    createdAt: row.created_at,
  };
}

function mapHub(row: HubRow): DestinationHub {
  return {
    slug: row.slug,
    name: row.name,
    state: row.state,
    aliases: row.aliases ?? [],
    nearestAirports: parseStops(row.nearest_airports),
    nearestStations: parseStops(row.nearest_stations),
    permitsRequired: row.permits_required,
    bestMonths: row.best_months ?? [],
    avoidMonths: row.avoid_months ?? [],
    avgDailyBudgetInr: row.avg_daily_budget_inr,
    summary: row.summary,
    createdAt: row.created_at,
  };
}

function normalizeSearchInput(
  input: PackageSearchInput | URLSearchParams = {},
): PackageSearchFilters {
  if (input instanceof URLSearchParams) {
    return packageSearchSchema.parse({
      destination: input.get("destination") ?? undefined,
      days: input.get("days") ?? undefined,
      people: input.get("people") ?? undefined,
      maxBudgetInr: input.get("maxBudgetInr") ?? undefined,
      month: input.get("month") ?? undefined,
      limit: input.get("limit") ?? undefined,
    });
  }
  return packageSearchSchema.parse(input);
}

/** Checks whether a Supabase user ID is listed in ADMIN_USER_IDS. */
export function isAdmin(userId: string): boolean {
  if (!userId) return false;
  return (
    process.env.ADMIN_USER_IDS?.split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .includes(userId) ?? false
  );
}

/** Applies marketplace package search criteria in memory. */
export function filterPackages(
  packages: AgentPackageWithAgent[],
  filters: PackageSearchFilters,
): AgentPackageWithAgent[] {
  const destTerm = filters.destination?.trim().toLowerCase();
  const maxMinor =
    filters.maxBudgetInr !== undefined ? filters.maxBudgetInr * 100 : undefined;

  return packages
    .filter((pkg) => {
      if (!pkg.active || !pkg.agent.active) return false;
      if (destTerm) {
        const matchesDest = pkg.destination.toLowerCase().includes(destTerm);
        const matchesState = pkg.states.some((s) =>
          s.toLowerCase().includes(destTerm),
        );
        if (!matchesDest && !matchesState) return false;
      }
      if (maxMinor !== undefined && pkg.priceInrMinor > maxMinor) return false;
      if (
        filters.days !== undefined &&
        Math.abs(pkg.durationDays - filters.days) > 2
      ) {
        return false;
      }
      if (
        filters.people !== undefined &&
        (pkg.minPax > filters.people || pkg.maxPax < filters.people)
      ) {
        return false;
      }
      if (
        filters.month !== undefined &&
        !pkg.bestMonths.includes(filters.month)
      ) {
        return false;
      }
      return true;
    })
    .slice(0, filters.limit);
}

/** Searches active packages joined with active travel agents. */
export async function searchPackages(
  filters: PackageSearchInput | URLSearchParams = {},
): Promise<AgentPackageWithAgent[]> {
  const parsed = normalizeSearchInput(filters);
  const db = admin();
  const { data, error } = await db
    .from("agent_packages")
    .select("*, travel_agents!inner(*)")
    .eq("active", true)
    .eq("travel_agents.active", true)
    .order("created_at", { ascending: false });
  if (error) throw dbError(error, "Unable to load travel packages.");
  const mapped = (data ?? []).map((row) =>
    mapPackageWithAgent(
      row as PackageRow & { travel_agents: AgentRow | AgentRow[] | null },
    ),
  );
  return filterPackages(mapped, parsed);
}

/** Fetches a single active package with a verified active agent profile by ID or slug. */
export async function getPackage(
  idOrSlug: string,
): Promise<AgentPackageWithAgent | null> {
  const key = z.string().trim().min(1).max(160).parse(idOrSlug);
  const isUuid = z.uuid().safeParse(key).success;
  const db = admin();
  let query = db
    .from("agent_packages")
    .select("*, travel_agents!inner(*)")
    .eq("active", true)
    .eq("travel_agents.active", true)
    .eq("travel_agents.verified", true);
  query = isUuid ? query.eq("id", key) : query.eq("slug", key.toLowerCase());
  const { data, error } = await query.maybeSingle();
  if (error) throw dbError(error, "Unable to load package details.");
  if (!data) return null;
  return mapPackageWithAgent(
    data as PackageRow & { travel_agents: AgentRow | AgentRow[] | null },
  );
}

/** Lists all active verified travel agents. */
export async function listAgents(): Promise<TravelAgent[]> {
  const db = admin();
  const { data, error } = await db
    .from("travel_agents")
    .select("*")
    .eq("active", true)
    .eq("verified", true)
    .order("rating_avg", { ascending: false })
    .order("name", { ascending: true });
  if (error) throw dbError(error, "Unable to load travel agents.");
  return (data ?? []).map(mapAgent);
}

/** Lists travel agents a user can manage (all if site admin, otherwise owned). */
export async function listManageableAgents(
  userId: string,
): Promise<TravelAgent[]> {
  if (!userId) throw new ApiError("Sign in to continue.", 401);
  const db = admin();
  let query = db
    .from("travel_agents")
    .select("*")
    .order("created_at", { ascending: false });
  if (!isAdmin(userId)) {
    query = query.eq("owner_user_id", userId);
  }
  const { data, error } = await query;
  if (error) throw dbError(error, "Unable to load managed agents.");
  return (data ?? []).map(mapAgent);
}

/** Lists packages belonging to the given agents for admin/partner management. */
export async function listManageablePackages(
  userId: string,
  agentIds: string[],
): Promise<AgentPackageWithAgent[]> {
  if (!userId) throw new ApiError("Sign in to continue.", 401);
  if (!isAdmin(userId) && agentIds.length === 0) return [];
  const db = admin();
  let query = db
    .from("agent_packages")
    .select("*, travel_agents!inner(*)")
    .order("created_at", { ascending: false });
  if (!isAdmin(userId)) {
    query = query.in("agent_id", agentIds);
  }
  const { data, error } = await query;
  if (error) throw dbError(error, "Unable to load packages.");
  return (data ?? []).map((row) =>
    mapPackageWithAgent(
      row as PackageRow & { travel_agents: AgentRow | AgentRow[] | null },
    ),
  );
}

/** Submits a user callback/quote inquiry for an active package. */
export async function createInquiry(
  userId: string,
  input: CreateInquiryInput | Record<string, unknown>,
): Promise<PackageInquiry> {
  if (!userId) throw new ApiError("Sign in to continue.", 401);
  const parsed = createInquirySchema.parse(input);
  const db = admin();

  const { data: pkg, error: pkgErr } = await db
    .from("agent_packages")
    .select("id, agent_id, active, travel_agents!inner(active)")
    .eq("id", parsed.packageId)
    .eq("active", true)
    .eq("travel_agents.active", true)
    .maybeSingle();
  if (pkgErr) throw dbError(pkgErr, "Unable to verify selected package.");
  if (!pkg) {
    throw new ApiError("Package not found or no longer active.", 404);
  }

  if (parsed.conversationId) {
    const { data: conv, error: convErr } = await db
      .from("conversations")
      .select("id, user_id")
      .eq("id", parsed.conversationId)
      .maybeSingle();
    if (convErr) throw dbError(convErr, "Unable to verify conversation.");
    if (!conv || conv.user_id !== userId) {
      throw new ApiError("Conversation does not belong to you.", 403);
    }
  }

  const { data, error } = await db
    .from("package_inquiries")
    .insert({
      package_id: pkg.id,
      agent_id: pkg.agent_id,
      user_id: userId,
      origin_city: parsed.originCity,
      travel_start: parsed.travelStart ?? null,
      pax: parsed.pax,
      budget_inr_minor:
        parsed.budgetInr !== undefined ? parsed.budgetInr * 100 : null,
      notes: parsed.notes,
      conversation_id: parsed.conversationId ?? null,
    })
    .select("*")
    .single();
  if (error || !data) throw dbError(error ?? {}, "Unable to submit inquiry.");
  return mapInquiry(data);
}

/** Lists inquiries submitted by the authenticated user with package & agent summaries. */
export async function listUserInquiries(
  userId: string,
): Promise<PackageInquiryWithDetails[]> {
  if (!userId) throw new ApiError("Sign in to continue.", 401);
  const db = admin();
  const { data, error } = await db
    .from("package_inquiries")
    .select(
      "*, agent_packages(id, title, slug, destination, duration_days, duration_nights, price_inr_minor, price_scope), travel_agents(id, name, slug, city, verified, whatsapp, email)",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw dbError(error, "Unable to load your inquiries.");

  type JoinedInquiry = InquiryRow & {
    agent_packages:
      | Pick<
          PackageRow,
          | "id"
          | "title"
          | "slug"
          | "destination"
          | "duration_days"
          | "duration_nights"
          | "price_inr_minor"
          | "price_scope"
        >
      | Pick<
          PackageRow,
          | "id"
          | "title"
          | "slug"
          | "destination"
          | "duration_days"
          | "duration_nights"
          | "price_inr_minor"
          | "price_scope"
        >[]
      | null;
    travel_agents:
      | Pick<
          AgentRow,
          "id" | "name" | "slug" | "city" | "verified" | "whatsapp" | "email"
        >
      | Pick<
          AgentRow,
          "id" | "name" | "slug" | "city" | "verified" | "whatsapp" | "email"
        >[]
      | null;
  };

  return (data ?? []).map((raw) => {
    const row = raw as JoinedInquiry;
    const pkg = single(row.agent_packages);
    const agent = single(row.travel_agents);
    return {
      ...mapInquiry(row),
      package: pkg
        ? {
            id: pkg.id,
            title: pkg.title,
            slug: pkg.slug,
            destination: pkg.destination,
            durationDays: pkg.duration_days,
            durationNights: pkg.duration_nights,
            priceInrMinor: pkg.price_inr_minor,
            priceInr: Math.round(pkg.price_inr_minor / 100),
            priceScope: (pkg.price_scope as PriceScope) || "person",
          }
        : null,
      agent: agent
        ? {
            id: agent.id,
            name: agent.name,
            slug: agent.slug,
            city: agent.city,
            verified: agent.verified,
            whatsapp: agent.whatsapp,
            email: agent.email,
          }
        : null,
    };
  });
}

/** Onboards a new travel agent (site admin only). */
export async function createAgent(
  userId: string,
  input: CreateAgentInput | Record<string, unknown>,
): Promise<TravelAgent> {
  if (!userId) throw new ApiError("Sign in to continue.", 401);
  if (!isAdmin(userId)) {
    throw new ApiError("Admin access required to onboard travel agents.", 403);
  }
  const parsed = createAgentSchema.parse(input);
  const db = admin();
  const { data, error } = await db
    .from("travel_agents")
    .insert({
      name: parsed.name,
      slug: parsed.slug,
      city: parsed.city,
      states_covered: parsed.statesCovered,
      verified: parsed.verified,
      whatsapp: parsed.whatsapp ?? null,
      email: parsed.email ?? null,
      website: parsed.website ?? null,
      bio: parsed.bio,
      active: true,
    })
    .select("*")
    .single();
  if (error || !data) throw dbError(error ?? {}, "Unable to create agent.");
  return mapAgent(data);
}

/** Creates a new travel package for an agent (site admin or agent owner). */
export async function createPackage(
  userId: string,
  input: CreatePackageInput | Record<string, unknown>,
): Promise<AgentPackageWithAgent> {
  if (!userId) throw new ApiError("Sign in to continue.", 401);
  const parsed = createPackageSchema.parse(input);
  const db = admin();

  const { data: agent, error: agentErr } = await db
    .from("travel_agents")
    .select("*")
    .eq("id", parsed.agentId)
    .maybeSingle();
  if (agentErr) throw dbError(agentErr, "Unable to verify travel agent.");
  if (!agent) throw new ApiError("Travel agent not found.", 404);
  if (!isAdmin(userId) && agent.owner_user_id !== userId) {
    throw new ApiError(
      "Admin or agent owner access required to add packages.",
      403,
    );
  }

  const { data, error } = await db
    .from("agent_packages")
    .insert({
      agent_id: agent.id,
      title: parsed.title,
      slug: parsed.slug,
      destination: parsed.destination,
      states: parsed.states,
      duration_days: parsed.durationDays,
      duration_nights: parsed.durationNights,
      price_inr_minor: parsed.priceInr * 100,
      price_scope: parsed.priceScope,
      min_pax: parsed.minPax,
      max_pax: parsed.maxPax,
      inclusions: parsed.inclusions,
      exclusions: parsed.exclusions,
      highlights: parsed.highlights,
      itinerary_summary: parsed.itinerarySummary as unknown as Json,
      best_months: parsed.bestMonths,
      customizable: parsed.customizable,
      active: true,
    })
    .select("*")
    .single();
  if (error || !data) throw dbError(error ?? {}, "Unable to create package.");
  return mapPackageWithAgent({ ...data, travel_agents: agent });
}

/** Public read of Indian destination hubs with optional substring/alias filter. */
export async function listHubs(
  query?: string | null,
): Promise<DestinationHub[]> {
  const db = admin();
  const { data, error } = await db
    .from("destination_hubs")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw dbError(error, "Unable to load destination hubs.");

  const hubs = (data ?? []).map(mapHub);
  const term = query?.trim().toLowerCase();
  if (!term) return hubs;

  return hubs.filter(
    (hub) =>
      hub.name.toLowerCase().includes(term) ||
      hub.state.toLowerCase().includes(term) ||
      hub.slug.toLowerCase().includes(term) ||
      hub.aliases.some((alias) => alias.toLowerCase().includes(term)),
  );
}
