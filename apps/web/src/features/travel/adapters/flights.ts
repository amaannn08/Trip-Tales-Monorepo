import {
  handoff,
  offer,
  trip,
  validLink,
  type DeepLink,
  type Result,
  type TransitHubResolution,
  type Trip,
} from "../contracts";
import { resolveTransitHubs } from "../hubs";

const CACHE_TTL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 6500;
const TRUSTED_FLIGHT_HOSTS = [
  "www.skyscanner.co.in",
  "www.google.com",
  "www.makemytrip.com",
] as const;

type Offer = ReturnType<typeof offer.parse>;

type CacheEntry = {
  offers: Offer[];
  expiresAt: number;
};

const flightCache = new Map<string, CacheEntry>();
let amadeusTokenCache: {
  token: string;
  expiresAt: number;
  cacheKey: string;
} | null = null;

export function clearFlightCache() {
  flightCache.clear();
  amadeusTokenCache = null;
}

function formatSkyscannerDate(isoDate: string): string {
  const [yyyy, mm, dd] = isoDate.split("-");
  return `${yyyy.slice(2)}${mm}${dd}`;
}

function formatMakeMyTripDate(isoDate: string): string {
  const [yyyy, mm, dd] = isoDate.split("-");
  return `${dd}/${mm}/${yyyy}`;
}

export function parseIsoDurationMinutes(iso?: string): number | undefined {
  if (!iso) return undefined;
  const match = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?$/i.exec(iso.trim());
  if (!match) return undefined;
  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  const total = days * 1440 + hours * 60 + minutes;
  return total > 0 ? total : undefined;
}

function buildFlightDeepLinks(
  input: Trip,
  hubs: TransitHubResolution,
): DeepLink[] {
  const orig = hubs.originAirport?.code;
  const dest = hubs.destAirport?.code;
  const yymmdd = formatSkyscannerDate(input.start);
  const ddmmyyyy = formatMakeMyTripDate(input.start);
  const origQuery = orig ? `${hubs.origin} (${orig})` : hubs.origin;
  const destQuery = dest ? `${hubs.destination} (${dest})` : hubs.destination;

  const candidates: DeepLink[] = [
    {
      provider: "Skyscanner",
      label:
        orig && dest
          ? `Search ${orig} → ${dest} flights on Skyscanner`
          : `Search flights to ${hubs.destination} on Skyscanner`,
      url:
        orig && dest
          ? `https://www.skyscanner.co.in/transport/flights/${orig.toLowerCase()}/${dest.toLowerCase()}/${yymmdd}/?adults=${input.people}`
          : "https://www.skyscanner.co.in/flights",
    },
    {
      provider: "Google Flights",
      label: `Compare ${orig ?? hubs.origin} → ${dest ?? hubs.destination} on Google Flights`,
      url: `https://www.google.com/travel/flights?q=${encodeURIComponent(
        `Flights to ${destQuery} from ${origQuery} on ${input.start}`,
      )}`,
    },
    {
      provider: "MakeMyTrip",
      label:
        orig && dest
          ? `Check ${orig} → ${dest} fares on MakeMyTrip`
          : `Search flights on MakeMyTrip`,
      url:
        orig && dest
          ? `https://www.makemytrip.com/flight/search?itinerary=${orig}-${dest}-${ddmmyyyy}&tripType=O&paxType=A-${input.people}_C-0_I-0&intl=false&cabinClass=E`
          : handoff.flights,
    },
  ];

  return candidates.filter((item) => validLink(item.url, TRUSTED_FLIGHT_HOSTS));
}

function buildFlightGuidance(hubs: TransitHubResolution): string {
  const orig = hubs.originAirport;
  const dest = hubs.destAirport;
  if (orig && dest && orig.code === dest.code) {
    return `Origin and destination share the same primary airport (${orig.code}). Consider a direct road/rail transfer: ${hubs.lastMileNote}`;
  }
  if (orig && dest) {
    return `Fly ${orig.code} → ${dest.code} (${dest.name}). ${hubs.lastMileNote}`;
  }
  return hubs.lastMileNote;
}

async function fetchAmadeusToken(
  baseUrl: string,
  clientId: string,
  clientSecret: string,
  signal?: AbortSignal,
): Promise<string> {
  const cacheKey = `${baseUrl}:${clientId}`;
  if (
    amadeusTokenCache &&
    amadeusTokenCache.cacheKey === cacheKey &&
    amadeusTokenCache.expiresAt > Date.now()
  ) {
    return amadeusTokenCache.token;
  }

  const res = await fetch(`${baseUrl}/v1/security/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
    cache: "no-store",
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)])
      : AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) throw new Error(`Amadeus auth failed (${res.status})`);
  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!data.access_token) throw new Error("Amadeus auth missing token");

  const ttlMs = Math.max((data.expires_in ?? 1700) - 60, 60) * 1000;
  amadeusTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + ttlMs,
    cacheKey,
  };
  return data.access_token;
}

type AmadeusSegment = {
  carrierCode?: string;
  number?: string;
  departure?: { iataCode?: string; at?: string };
  arrival?: { iataCode?: string; at?: string };
};

type AmadeusOffer = {
  id?: string;
  itineraries?: { duration?: string; segments?: AmadeusSegment[] }[];
  price?: { grandTotal?: string; total?: string; currency?: string };
  travelerPricings?: { price?: { total?: string; currency?: string } }[];
};

async function fetchAmadeusFlights(
  input: Trip,
  origCode: string,
  destCode: string,
  primaryLink: string,
  signal?: AbortSignal,
): Promise<Offer[]> {
  const clientId = process.env.AMADEUS_CLIENT_ID!;
  const clientSecret = process.env.AMADEUS_CLIENT_SECRET!;
  const baseUrl = (
    process.env.AMADEUS_BASE_URL || "https://test.api.amadeus.com"
  ).replace(/\/$/, "");

  const token = await fetchAmadeusToken(baseUrl, clientId, clientSecret, signal);
  const query = new URLSearchParams({
    originLocationCode: origCode,
    destinationLocationCode: destCode,
    departureDate: input.start,
    adults: String(input.people),
    currencyCode: input.currency,
    max: "10",
  });

  const res = await fetch(`${baseUrl}/v2/shopping/flight-offers?${query}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)])
      : AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) throw new Error(`Amadeus offers failed (${res.status})`);
  const payload = (await res.json()) as {
    data?: AmadeusOffer[];
    dictionaries?: { carriers?: Record<string, string> };
  };

  const carriers = payload.dictionaries?.carriers ?? {};
  const retrievedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + CACHE_TTL_MS).toISOString();
  const normalized: Offer[] = [];

  for (const item of payload.data ?? []) {
    const itinerary = item.itineraries?.[0];
    const segments = itinerary?.segments ?? [];
    if (!segments.length) continue;

    const first = segments[0];
    const last = segments[segments.length - 1];
    const carrierCode = first.carrierCode ?? "FL";
    const airline = carriers[carrierCode] || carrierCode;
    const flightNums = segments
      .map((s) => `${s.carrierCode ?? ""}${s.number ?? ""}`.trim())
      .filter(Boolean)
      .join(" / ");
    const stops = Math.max(0, segments.length - 1);
    const stopLabel =
      stops === 0 ? "Non-stop" : stops === 1 ? "1 stop" : `${stops} stops`;
    const durationMinutes = parseIsoDurationMinutes(itinerary?.duration);
    const durationLabel = durationMinutes
      ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`
      : "Duration n/a";

    const perPersonRaw = item.travelerPricings?.[0]?.price?.total;
    const rawAmount = Number(
      perPersonRaw ?? item.price?.grandTotal ?? item.price?.total,
    );
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) continue;

    const offerCurrency =
      item.travelerPricings?.[0]?.price?.currency ||
      item.price?.currency ||
      input.currency;
    if (offerCurrency !== input.currency) continue;

    const depTime = first.departure?.at?.slice(11, 16) ?? "";
    const arrTime = last.arrival?.at?.slice(11, 16) ?? "";
    const timing = depTime && arrTime ? ` · ${depTime} → ${arrTime}` : "";

    const parsed = offer.safeParse({
      id: `amadeus-${item.id ?? `${origCode}-${destCode}-${flightNums}`}`.slice(
        0,
        200,
      ),
      provider: "Amadeus",
      title: `${airline} ${flightNums} (${origCode} → ${destCode})`.slice(
        0,
        200,
      ),
      details: `${stopLabel} · ${durationLabel}${timing}`.slice(0, 1200),
      amountMinor: Math.round(rawAmount * 100),
      currency: offerCurrency,
      scope: perPersonRaw || input.people === 1 ? "person" : "group",
      taxesIncluded: true,
      availability: "available",
      retrievedAt,
      expiresAt,
      ...(durationMinutes ? { durationMinutes } : {}),
      url: primaryLink,
      sourceType: "live",
    });

    if (parsed.success) normalized.push(parsed.data);
  }

  return normalized;
}

type RapidSkyscannerItinerary = {
  id?: string;
  price?: { raw?: number; amount?: number; currency?: string };
  deepLink?: string;
  url?: string;
  legs?: {
    durationInMinutes?: number;
    stopCount?: number;
    departure?: string;
    arrival?: string;
    carriers?: { marketing?: { name?: string; alternateId?: string }[] };
    segments?: { flightNumber?: string; marketingCarrier?: { alternateId?: string } }[];
  }[];
};

async function fetchSkyscannerRapidApi(
  input: Trip,
  origCode: string,
  destCode: string,
  primaryLink: string,
  signal?: AbortSignal,
): Promise<Offer[]> {
  const key = process.env.RAPIDAPI_KEY!;
  const host = process.env.SKYSCANNER_RAPIDAPI_HOST!;
  const query = new URLSearchParams({
    fromEntityId: origCode,
    toEntityId: destCode,
    departDate: input.start,
    adults: String(input.people),
    currency: input.currency,
    market: "IN",
  });

  const res = await fetch(`https://${host}/flights/search-one-way?${query}`, {
    method: "GET",
    headers: {
      "x-rapidapi-key": key,
      "x-rapidapi-host": host,
    },
    cache: "no-store",
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)])
      : AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) throw new Error(`Skyscanner RapidAPI failed (${res.status})`);
  const payload = (await res.json()) as {
    data?: { itineraries?: RapidSkyscannerItinerary[] };
    itineraries?: RapidSkyscannerItinerary[];
    results?: RapidSkyscannerItinerary[];
  };

  const itineraries =
    payload.data?.itineraries ??
    payload.itineraries ??
    payload.results ??
    [];

  const retrievedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + CACHE_TTL_MS).toISOString();
  const normalized: Offer[] = [];

  for (const item of itineraries.slice(0, 10)) {
    const leg = item.legs?.[0];
    const carrier = leg?.carriers?.marketing?.[0];
    const airline = carrier?.name || carrier?.alternateId || "Airline";
    const segNum = leg?.segments?.[0]
      ? `${leg.segments[0].marketingCarrier?.alternateId ?? carrier?.alternateId ?? ""}${leg.segments[0].flightNumber ?? ""}`
      : "";
    const rawAmount = Number(item.price?.raw ?? item.price?.amount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) continue;

    const currency = item.price?.currency || input.currency;
    if (currency !== input.currency) continue;

    const stops = Math.max(0, leg?.stopCount ?? 0);
    const stopLabel =
      stops === 0 ? "Non-stop" : stops === 1 ? "1 stop" : `${stops} stops`;
    const durationMinutes =
      typeof leg?.durationInMinutes === "number" && leg.durationInMinutes > 0
        ? Math.round(leg.durationInMinutes)
        : undefined;
    const durationLabel = durationMinutes
      ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`
      : "Duration n/a";
    const candidateUrl = item.deepLink || item.url || "";
    const safeUrl = validLink(candidateUrl, TRUSTED_FLIGHT_HOSTS)
      ? candidateUrl
      : primaryLink;

    const parsed = offer.safeParse({
      id: `skyscanner-${item.id ?? `${origCode}-${destCode}-${segNum}`}`.slice(
        0,
        200,
      ),
      provider: "Skyscanner",
      title: `${airline}${segNum ? ` ${segNum}` : ""} (${origCode} → ${destCode})`.slice(
        0,
        200,
      ),
      details: `${stopLabel} · ${durationLabel}`.slice(0, 1200),
      amountMinor: Math.round(rawAmount * 100),
      currency,
      scope: input.people === 1 ? "person" : "group",
      taxesIncluded: true,
      availability: "available",
      retrievedAt,
      expiresAt,
      ...(durationMinutes ? { durationMinutes } : {}),
      url: safeUrl,
      sourceType: "live",
    });

    if (parsed.success) normalized.push(parsed.data);
  }

  return normalized;
}

/**
 * Searches flights using Amadeus Self-Service v2 or Skyscanner RapidAPI when configured,
 * with a 5-minute in-memory cache and verified Skyscanner/Google Flights/MakeMyTrip
 * deep-link fallback when API keys are absent or providers fail.
 */
export async function searchFlights(
  rawInput: Trip,
  options?: { signal?: AbortSignal },
): Promise<Result> {
  const input = trip.parse(rawInput);
  const hubs = resolveTransitHubs(input.origin, input.destination);
  const deepLinks = buildFlightDeepLinks(input, hubs);
  const primaryLink = deepLinks[0]?.url ?? handoff.flights;
  const guidance = buildFlightGuidance(hubs);

  const origCode = hubs.originAirport?.code;
  const destCode = hubs.destAirport?.code;

  if (!origCode || !destCode || origCode === destCode) {
    return {
      offers: [],
      providersUnavailable: 0,
      link: primaryLink,
      hubs,
      deepLinks,
      guidance,
      mode: "fallback",
    };
  }

  const hasAmadeus = Boolean(
    process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET,
  );
  const hasSkyscanner = Boolean(
    process.env.RAPIDAPI_KEY && process.env.SKYSCANNER_RAPIDAPI_HOST,
  );

  if (!hasAmadeus && !hasSkyscanner) {
    return {
      offers: [],
      providersUnavailable: 0,
      link: primaryLink,
      hubs,
      deepLinks,
      guidance,
      mode: "fallback",
    };
  }

  const providerTag = hasAmadeus ? "amadeus" : "skyscanner";
  const cacheKey = `${providerTag}:${origCode}:${destCode}:${input.start}:${input.end}:${input.people}:${input.currency}`;
  const cached = flightCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      offers: cached.offers.map((o) => ({ ...o, sourceType: "cached" })),
      providersUnavailable: 0,
      link: primaryLink,
      hubs,
      deepLinks,
      guidance,
      mode: "cached",
    };
  }
  if (cached) flightCache.delete(cacheKey);

  let providersUnavailable = 0;

  if (hasAmadeus) {
    try {
      const offers = await fetchAmadeusFlights(
        input,
        origCode,
        destCode,
        primaryLink,
        options?.signal,
      );
      flightCache.set(cacheKey, {
        offers,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
      return {
        offers,
        providersUnavailable: 0,
        link: primaryLink,
        hubs,
        deepLinks,
        guidance,
        mode: "live",
      };
    } catch {
      providersUnavailable += 1;
    }
  }

  if (hasSkyscanner) {
    try {
      const offers = await fetchSkyscannerRapidApi(
        input,
        origCode,
        destCode,
        primaryLink,
        options?.signal,
      );
      flightCache.set(cacheKey, {
        offers,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
      return {
        offers,
        providersUnavailable,
        link: primaryLink,
        hubs,
        deepLinks,
        guidance,
        mode: "live",
      };
    } catch {
      providersUnavailable += 1;
    }
  }

  return {
    offers: [],
    providersUnavailable,
    link: primaryLink,
    hubs,
    deepLinks,
    guidance,
    mode: "fallback",
  };
}
