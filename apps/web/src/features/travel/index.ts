import { z } from "zod";
import {
  category,
  offer,
  trip,
  handoff,
  place,
  validLink,
  type DeepLink,
  type Result,
} from "./contracts";
import { resolveTransitHubs } from "./hubs";
import { searchFlights, clearFlightCache } from "./adapters/flights";
import { searchTrains, clearTrainCache } from "./adapters/trains";
import { ApiError } from "@/shared/admin";

export { validLink, resolveTransitHubs, searchFlights, searchTrains, clearFlightCache, clearTrainCache };
export type { AirportHub, StationHub, TransitHubResolution, DeepLink, Result, Trip, Category } from "./contracts";

const provider = z.object({
  endpoint: z.url().startsWith("https://"),
  token: z.string(),
  categories: z.array(category),
  hosts: z.array(z.string()),
});

function configuredProviders() {
  try {
    return z
      .array(provider)
      .max(6)
      .parse(JSON.parse(process.env.TRAVEL_PROVIDERS || "[]"));
  } catch {
    return [];
  }
}

export async function compare(kind: string, input: unknown): Promise<Result> {
  const mode = category.parse(kind),
    data = trip.parse(input);
  if (mode === "hotels" && data.start === data.end)
    throw new ApiError("Choose at least one night.");

  const hubs = resolveTransitHubs(data.origin, data.destination);
  const providers = configuredProviders().filter((p) =>
    p.categories.includes(mode),
  );

  const [settled, adapterResult] = await Promise.all([
    Promise.allSettled(
      providers.map(async (p) => {
        const response = await fetch(p.endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + p.token,
          },
          body: JSON.stringify({ category: mode, ...data }),
          signal: AbortSignal.timeout(6500),
          cache: "no-store",
          redirect: "error",
        });
        if (!response.ok) throw Error("Provider unavailable");
        return z
          .array(offer)
          .max(100)
          .parse(await response.json())
          .filter(
            (item) =>
              item.currency === data.currency &&
              validLink(item.url, p.hosts) &&
              Date.parse(item.expiresAt) > Date.now() &&
              item.availability !== "unavailable",
          );
      }),
    ),
    mode === "flights"
      ? searchFlights(data)
      : mode === "trains"
        ? searchTrains(data)
        : Promise.resolve<Result | null>(null),
  ]);

  const providerOffers = settled.flatMap((result) =>
    result.status === "fulfilled" ? result.value : [],
  );
  const providerFailures = settled.filter((r) => r.status === "rejected").length;
  const adapterOffers = adapterResult?.offers ?? [];
  const allOffers = [...adapterOffers, ...providerOffers];

  const defaultLinks: DeepLink[] = [
    {
      provider: mode === "hotels" ? "MakeMyTrip" : "redBus",
      label: `Search ${mode} for ${hubs.destination} on ${new URL(handoff[mode]).hostname}`,
      url: handoff[mode],
    },
  ];

  return {
    link: adapterResult?.link ?? handoff[mode],
    offers: allOffers,
    providersUnavailable:
      providerFailures + (adapterResult?.providersUnavailable ?? 0),
    hubs: adapterResult?.hubs ?? hubs,
    deepLinks: adapterResult?.deepLinks ?? defaultLinks,
    guidance: adapterResult?.guidance ?? hubs.lastMileNote,
    mode:
      adapterResult?.mode === "cached" && providerOffers.length === 0
        ? "cached"
        : allOffers.length > 0
          ? "live"
          : (adapterResult?.mode ?? "fallback"),
  };
}

async function lookup(url: string) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(4500),
    next: { revalidate: 900 },
  });
  if (!res.ok) throw new ApiError("Location service unavailable", 503);
  return res.json();
}

export async function locations(value: unknown) {
  const data = await lookup(
    "https://geocoding-api.open-meteo.com/v1/search?count=5&name=" +
      encodeURIComponent(place.parse(value)),
  );
  return z
    .array(
      z.object({
        name: z.string(),
        country: z.string().optional(),
        admin1: z.string().optional(),
        latitude: z.number(),
        longitude: z.number(),
        timezone: z.string().optional(),
      }),
    )
    .parse(data.results ?? []);
}

export async function weather(value: unknown) {
  const [match] = await locations(value);
  if (!match) throw new ApiError("Place not found", 404);
  const data = await lookup(
    "https://api.open-meteo.com/v1/forecast?latitude=" +
      match.latitude +
      "&longitude=" +
      match.longitude +
      "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto",
  );
  return {
    match,
    forecast: data.daily,
    units: data.daily_units,
    source: "https://open-meteo.com/",
  };
}

export async function route(origin: unknown, destination: unknown) {
  const [[a], [b]] = await Promise.all([
    locations(origin),
    locations(destination),
  ]);
  if (!a || !b) throw new ApiError("Place not found", 404);
  const url = process.env.OSRM_URL;
  if (!url) throw new ApiError("Routing provider unconfigured", 503);
  const result = await lookup(
    url +
      "/route/v1/driving/" +
      a.longitude +
      "," +
      a.latitude +
      ";" +
      b.longitude +
      "," +
      b.latitude +
      "?overview=false",
  );
  const leg = result.routes?.[0];
  if (!leg) throw new ApiError("Route unavailable", 404);
  return {
    from: a,
    to: b,
    kilometers: leg.distance / 1000,
    minutes: Math.ceil(leg.duration / 60),
  };
}
