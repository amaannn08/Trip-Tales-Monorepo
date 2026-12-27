import { findDestinationNotes, type DestinationNote } from "../knowledge";
import { search } from "../search";
import { searchPackages, type AgentPackageWithAgent } from "../agents";
import {
  resolveTransitHubs,
  searchFlights,
  searchTrains,
  weather,
  type Result as TravelResult,
  type TransitHubResolution,
} from "../travel";
import type { ChatCard } from "./cards";
import { getRegionalCircuit, type RegionalCircuit } from "./circuits";
import type { TripIntent } from "./router";

export type AssistantReference = {
  id: string;
  title: string;
  excerpt: string;
  url?: string;
  sourceType?: "official" | "traveller_report";
  checkedOn?: string;
  publishedOn?: string | null;
  relation?: string | null;
  place?: string;
  relatedPlace?: string | null;
};

export type GroundedContext = {
  intent: TripIntent;
  hubs: TransitHubResolution | null;
  regionalCircuit: RegionalCircuit | null;
  weather: {
    place: string;
    dates: string[];
    maxC: number[];
    minC: number[];
    precipChance: number[];
  } | null;
  flights: {
    guidance: string;
    mode: string;
    offers: {
      provider: string;
      title: string;
      details: string;
      amountInr: number;
      scope: string;
    }[];
    deepLinks: { provider: string; label: string }[];
  } | null;
  trains: {
    guidance: string;
    mode: string;
    offers: {
      provider: string;
      title: string;
      details: string;
      amountInr: number;
      availability: string;
    }[];
    deepLinks: { provider: string; label: string }[];
  } | null;
  packages: {
    slug: string;
    title: string;
    destination: string;
    durationDays: number;
    durationNights: number;
    priceInr: number;
    priceScope: string;
    agentName: string;
    verified: boolean;
    highlights: string[];
  }[];
  evidence: (AssistantReference & { number: number })[];
};

export type OrchestratedResult = {
  references: AssistantReference[];
  cards: ChatCard[];
  tools: string[];
  hubs: TransitHubResolution | null;
  groundedContext: GroundedContext;
};

function addDaysIso(baseIso: string, deltaDays: number): string {
  const ms = Date.parse(`${baseIso}T00:00:00Z`);
  return new Date(ms + deltaDays * 86_400_000).toISOString().slice(0, 10);
}

function resolveDefaultDates(intent: TripIntent): { start: string; end: string } {
  const todayIso = new Date().toISOString().slice(0, 10);
  const start = intent.startDate ?? addDaysIso(todayIso, 7);
  if (intent.endDate && intent.endDate >= start) {
    return { start, end: intent.endDate };
  }
  const spanDays = Math.max((intent.days ?? 4) - 1, 1);
  return { start, end: addDaysIso(start, spanDays) };
}

function buildReferences(
  notes: DestinationNote[],
  stories: { id: string; title: string; description: string }[],
): AssistantReference[] {
  const references: AssistantReference[] = [];

  for (const note of notes) {
    const id = `knowledge:${note.id}`;
    if (references.length >= 12 || references.some((r) => r.id === id)) continue;
    references.push({
      id,
      title: `${note.title} · ${note.publisher}`,
      excerpt: note.excerpt,
      url: note.url,
      sourceType: note.kind,
      checkedOn: note.checked_on,
      publishedOn: note.published_on,
      relation: note.relation,
      place: note.place,
      relatedPlace: note.related_place,
    });
  }

  for (const item of stories) {
    if (references.length >= 12 || references.some((r) => r.id === item.id)) {
      continue;
    }
    references.push({
      id: item.id,
      title: item.title,
      excerpt: item.description.slice(0, 500),
      sourceType: "traveller_report",
    });
  }

  return references;
}

function summarizeWeather(
  data: Awaited<ReturnType<typeof weather>> | null,
): GroundedContext["weather"] {
  if (!data?.forecast) return null;
  const f = data.forecast as {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
  };
  if (!Array.isArray(f.time) || f.time.length === 0) return null;
  return {
    place: data.match.name,
    dates: f.time.slice(0, 5),
    maxC: (f.temperature_2m_max ?? []).slice(0, 5),
    minC: (f.temperature_2m_min ?? []).slice(0, 5),
    precipChance: (f.precipitation_probability_max ?? []).slice(0, 5),
  };
}

/**
 * Fans out KB, community stories, verified partner packages, flights, trains,
 * and weather in parallel, returning typed UI cards, grounded references, and
 * a compact JSON context bundle for the LLM.
 */
export async function orchestrateTripContext({
  question,
  intent,
  signal,
}: {
  question: string;
  intent: TripIntent;
  signal?: AbortSignal;
}): Promise<OrchestratedResult> {
  const destination = intent.destination?.trim();
  const origin = intent.origin?.trim();
  const hubs = destination
    ? resolveTransitHubs(origin || "", destination)
    : null;
  const regionalCircuit = destination
    ? getRegionalCircuit(destination, intent.days)
    : null;
  const { start, end } = resolveDefaultDates(intent);
  const searchOrigin = origin || "India";
  const displayOrigin = origin || "Your city";
  const displayDestination = hubs?.destination || destination || "";

  const transitTrip = destination
    ? {
        origin: searchOrigin,
        destination,
        start,
        end,
        people: intent.people,
        rooms: 1,
        currency: "INR" as const,
      }
    : null;

  const tools: string[] = [];

  const [notesRes, storiesRes, packagesRes, flightsRes, trainsRes, weatherRes] =
    await Promise.allSettled([
      (async () => {
        tools.push("searchDestinationKnowledge");
        return findDestinationNotes(
          question,
          destination ? { destination } : undefined,
        );
      })(),
      (async () => {
        tools.push("searchExperiences");
        return search(
          new URLSearchParams({
            q: destination || question.slice(0, 160),
            limit: "4",
          }),
        );
      })(),
      destination || intent.needsPackages
        ? (async () => {
            tools.push("searchPackages");
            return searchPackages({
              ...(destination ? { destination } : {}),
              ...(intent.days !== undefined ? { days: intent.days } : {}),
              people: intent.people,
              ...(intent.budgetInr !== undefined
                ? { maxBudgetInr: intent.budgetInr }
                : {}),
              limit: 4,
            });
          })()
        : Promise.resolve<AgentPackageWithAgent[]>([]),
      transitTrip && intent.needsFlights
        ? (async () => {
            tools.push("searchFlights");
            return searchFlights(transitTrip, { signal });
          })()
        : Promise.resolve<TravelResult | null>(null),
      transitTrip && intent.needsTrains
        ? (async () => {
            tools.push("searchTrains");
            return searchTrains(transitTrip, { signal });
          })()
        : Promise.resolve<TravelResult | null>(null),
      destination
        ? (async () => {
            tools.push("getWeather");
            return weather(destination);
          })()
        : Promise.resolve(null),
    ]);

  const notes = notesRes.status === "fulfilled" ? notesRes.value : [];
  const stories =
    storiesRes.status === "fulfilled" ? storiesRes.value.items : [];
  const packages = packagesRes.status === "fulfilled" ? packagesRes.value : [];
  const flightsResult =
    flightsRes.status === "fulfilled" ? flightsRes.value : null;
  const trainsResult =
    trainsRes.status === "fulfilled" ? trainsRes.value : null;
  const weatherData =
    weatherRes.status === "fulfilled" ? summarizeWeather(weatherRes.value) : null;

  const references = buildReferences(notes, stories);
  const cards: ChatCard[] = [];

  if (hubs?.knownDestination && hubs.permitsRequired) {
    cards.push({
      type: "permit_alert",
      destination: displayDestination,
      permits: hubs.permitsRequired,
      bestMonths: hubs.bestMonths,
      avgDailyBudgetInr: hubs.avgDailyBudgetInr,
    });
  }

  if (
    flightsResult &&
    displayDestination &&
    (flightsResult.offers.length > 0 || (flightsResult.deepLinks?.length ?? 0) > 0)
  ) {
    cards.push({
      type: "flights",
      origin: displayOrigin,
      destination: displayDestination,
      ...(hubs?.originAirport?.code
        ? { originCode: hubs.originAirport.code }
        : {}),
      ...(hubs?.destAirport?.code ? { destCode: hubs.destAirport.code } : {}),
      ...(flightsResult.guidance ? { guidance: flightsResult.guidance } : {}),
      offers: flightsResult.offers.slice(0, 5),
      deepLinks: flightsResult.deepLinks ?? [],
    });
  }

  if (
    trainsResult &&
    displayDestination &&
    (trainsResult.offers.length > 0 ||
      Boolean(hubs?.destStation) ||
      intent.needsTrains)
  ) {
    if (trainsResult.offers.length > 0 || hubs?.destStation) {
      cards.push({
        type: "trains",
        origin: displayOrigin,
        destination: displayDestination,
        ...(hubs?.originStation?.code
          ? { originCode: hubs.originStation.code }
          : {}),
        ...(hubs?.destStation?.code ? { destCode: hubs.destStation.code } : {}),
        ...(trainsResult.guidance ? { guidance: trainsResult.guidance } : {}),
        offers: trainsResult.offers.slice(0, 5),
        deepLinks: trainsResult.deepLinks ?? [],
      });
    }
  }

  if (packages.length > 0) {
    cards.push({
      type: "agent_packages",
      destination: displayDestination || packages[0].destination,
      packages: packages.slice(0, 4).map((pkg) => ({
        id: pkg.id,
        slug: pkg.slug,
        title: pkg.title,
        destination: pkg.destination,
        durationDays: pkg.durationDays,
        durationNights: pkg.durationNights,
        priceInrMinor: pkg.priceInrMinor,
        priceScope: pkg.priceScope,
        agentName: pkg.agent.name,
        verified: pkg.agent.verified,
        highlights: pkg.highlights.slice(0, 4),
      })),
    });
  }

  if (destination && (intent.needsItinerary || cards.length > 0)) {
    cards.push({
      type: "itinerary_action",
      destination: displayDestination,
      ...(origin ? { origin } : {}),
      ...(intent.startDate ? { start: intent.startDate } : {}),
      ...(intent.endDate ? { end: intent.endDate } : {}),
      people: intent.people,
      ...(intent.budgetInr !== undefined ? { budgetInr: intent.budgetInr } : {}),
    });
  }

  const groundedContext: GroundedContext = {
    intent,
    hubs,
    regionalCircuit,
    weather: weatherData,
    flights: flightsResult
      ? {
          guidance: flightsResult.guidance ?? hubs?.lastMileNote ?? "",
          mode: flightsResult.mode ?? "fallback",
          offers: flightsResult.offers.slice(0, 3).map((o) => ({
            provider: o.provider,
            title: o.title,
            details: o.details,
            amountInr: Math.round(o.amountMinor / 100),
            scope: o.scope,
          })),
          deepLinks: (flightsResult.deepLinks ?? []).map((d) => ({
            provider: d.provider,
            label: d.label,
          })),
        }
      : null,
    trains: trainsResult
      ? {
          guidance: trainsResult.guidance ?? hubs?.lastMileNote ?? "",
          mode: trainsResult.mode ?? "fallback",
          offers: trainsResult.offers.slice(0, 3).map((o) => ({
            provider: o.provider,
            title: o.title,
            details: o.details,
            amountInr: Math.round(o.amountMinor / 100),
            availability: o.availability,
          })),
          deepLinks: (trainsResult.deepLinks ?? []).map((d) => ({
            provider: d.provider,
            label: d.label,
          })),
        }
      : null,
    packages: packages.slice(0, 4).map((p) => ({
      slug: p.slug,
      title: p.title,
      destination: p.destination,
      durationDays: p.durationDays,
      durationNights: p.durationNights,
      priceInr: p.priceInr,
      priceScope: p.priceScope,
      agentName: p.agent.name,
      verified: p.agent.verified,
      highlights: p.highlights.slice(0, 4),
    })),
    evidence: references.map((ref, idx) => ({
      ...ref,
      number: idx + 1,
    })),
  };

  return {
    references,
    cards,
    tools,
    hubs,
    groundedContext,
  };
}
