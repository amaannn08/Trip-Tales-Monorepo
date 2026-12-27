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
const TRUSTED_TRAIN_HOSTS = ["www.irctc.co.in", "www.confirmtkt.com"] as const;
const SUPPORTED_CLASSES = ["SL", "3A", "2A", "CC", "1A"] as const;

type Offer = ReturnType<typeof offer.parse>;

type CacheEntry = {
  offers: Offer[];
  expiresAt: number;
};

const trainCache = new Map<string, CacheEntry>();

export function clearTrainCache() {
  trainCache.clear();
}

function formatConfirmTktDate(isoDate: string): string {
  const [yyyy, mm, dd] = isoDate.split("-");
  return `${dd}-${mm}-${yyyy}`;
}

function parseTrainDurationMinutes(raw?: string): number | undefined {
  if (!raw) return undefined;
  const colon = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (colon) {
    const mins = Number(colon[1]) * 60 + Number(colon[2]);
    return mins > 0 ? mins : undefined;
  }
  const text = /(?:(\d+)h)?\s*(?:(\d+)m)?/i.exec(raw.trim());
  if (text && (text[1] || text[2])) {
    const mins = Number(text[1] ?? 0) * 60 + Number(text[2] ?? 0);
    return mins > 0 ? mins : undefined;
  }
  return undefined;
}

function mapTrainAvailability(
  status?: string,
): "available" | "unknown" | "unavailable" {
  if (!status) return "unknown";
  const upper = status.toUpperCase();
  if (
    upper.includes("REGRET") ||
    upper.includes("NOT AVAILABLE") ||
    upper.includes("CANCEL")
  ) {
    return "unavailable";
  }
  if (
    upper.includes("AVL") ||
    upper.includes("AVAILABLE") ||
    upper.includes("RAC") ||
    upper.includes("WL")
  ) {
    return "available";
  }
  return "unknown";
}

function buildTrainDeepLinks(
  input: Trip,
  hubs: TransitHubResolution,
): DeepLink[] {
  const orig = hubs.originStation;
  const dest = hubs.destStation;
  const dateStr = formatConfirmTktDate(input.start);

  const candidates: DeepLink[] = [];
  if (orig && dest) {
    candidates.push({
      provider: "ConfirmTkt",
      label: `Search ${orig.code} → ${dest.code} trains on ConfirmTkt`,
      url: `https://www.confirmtkt.com/rbooking-d/trains/from-${orig.code}-to-${dest.code}/${dateStr}`,
    });
  }
  candidates.push({
    provider: "IRCTC",
    label:
      orig && dest
        ? `Check ${orig.code} (${orig.name}) → ${dest.code} (${dest.name}) on IRCTC`
        : "Search trains on IRCTC",
    url: "https://www.irctc.co.in/nget/train-search",
  });

  return candidates.filter((item) => validLink(item.url, TRUSTED_TRAIN_HOSTS));
}

function buildTrainGuidance(hubs: TransitHubResolution): string {
  const orig = hubs.originStation;
  const dest = hubs.destStation;
  if (!dest) {
    return `No direct railhead for ${hubs.destination}. ${hubs.lastMileNote}`;
  }
  if (orig && orig.code === dest.code) {
    return `Origin and destination share the same railhead (${orig.code}). ${hubs.lastMileNote}`;
  }
  if (orig) {
    return `Train ${orig.code} (${orig.name}) → ${dest.code} (${dest.name}). ${hubs.lastMileNote}`;
  }
  return `Nearest destination railhead: ${dest.code} (${dest.name}). ${hubs.lastMileNote}`;
}

type RapidIrctcClassEntry = {
  classType?: string;
  class?: string;
  code?: string;
  fare?: number | string;
  price?: number | string;
  status?: string;
  availability?: string;
};

type RapidIrctcTrain = {
  train_number?: string;
  trainNumber?: string;
  train_name?: string;
  trainName?: string;
  from_std?: string;
  departureTime?: string;
  fromTime?: string;
  to_sta?: string;
  arrivalTime?: string;
  toTime?: string;
  duration?: string;
  class_type?: string[];
  classes?: (string | RapidIrctcClassEntry)[];
  availability?: RapidIrctcClassEntry[];
};

function normalizeClasses(train: RapidIrctcTrain): RapidIrctcClassEntry[] {
  if (Array.isArray(train.availability) && train.availability.length > 0) {
    return train.availability;
  }
  if (Array.isArray(train.classes) && train.classes.length > 0) {
    return train.classes.map((entry) =>
      typeof entry === "string" ? { classType: entry } : entry,
    );
  }
  if (Array.isArray(train.class_type) && train.class_type.length > 0) {
    return train.class_type.map((code) => ({ classType: code }));
  }
  return [{ classType: "3A" }];
}

async function fetchIrctcTrains(
  input: Trip,
  origCode: string,
  destCode: string,
  primaryLink: string,
  signal?: AbortSignal,
): Promise<Offer[]> {
  const key = process.env.RAPIDAPI_KEY!;
  const host = process.env.IRCTC_RAPIDAPI_HOST!;
  const query = new URLSearchParams({
    fromStationCode: origCode,
    toStationCode: destCode,
    dateOfJourney: input.start,
  });

  const res = await fetch(
    `https://${host}/api/v3/trainBetweenStations?${query}`,
    {
      method: "GET",
      headers: {
        "x-rapidapi-key": key,
        "x-rapidapi-host": host,
      },
      cache: "no-store",
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)])
        : AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );

  if (!res.ok) throw new Error(`IRCTC RapidAPI failed (${res.status})`);
  const payload = (await res.json()) as {
    data?: RapidIrctcTrain[];
    trains?: RapidIrctcTrain[];
  };
  const trains = Array.isArray(payload)
    ? (payload as RapidIrctcTrain[])
    : (payload.data ?? payload.trains ?? []);

  const retrievedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + CACHE_TTL_MS).toISOString();
  const normalized: Offer[] = [];

  for (const train of trains.slice(0, 15)) {
    const trainNo = String(train.train_number ?? train.trainNumber ?? "").trim();
    const trainName = String(train.train_name ?? train.trainName ?? "Express").trim();
    if (!trainNo) continue;

    const dep = train.from_std ?? train.departureTime ?? train.fromTime ?? "";
    const arr = train.to_sta ?? train.arrivalTime ?? train.toTime ?? "";
    const durationMinutes = parseTrainDurationMinutes(train.duration);
    const durationLabel = train.duration
      ? train.duration
      : durationMinutes
        ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`
        : "Duration n/a";
    const timing = dep && arr ? `Dep ${dep} → Arr ${arr} · ` : "";

    const entries = normalizeClasses(train).filter((c) => {
      const code = (c.classType ?? c.class ?? c.code ?? "").toUpperCase();
      return (SUPPORTED_CLASSES as readonly string[]).includes(code);
    });

    const classEntries = entries.length > 0 ? entries : [{ classType: "SL" }];

    for (const cls of classEntries) {
      const classCode = (
        cls.classType ??
        cls.class ??
        cls.code ??
        "SL"
      ).toUpperCase();
      const rawFare = Number(cls.fare ?? cls.price ?? 0);
      const amountMinor =
        Number.isFinite(rawFare) && rawFare > 0 ? Math.round(rawFare * 100) : 0;
      const statusText = cls.status ?? cls.availability ?? "";
      const avail = mapTrainAvailability(statusText);
      if (avail === "unavailable") continue;

      const parsed = offer.safeParse({
        id: `irctc-${trainNo}-${classCode}`.slice(0, 200),
        provider: "IRCTC",
        title: `${trainNo} ${trainName} · ${classCode} (${origCode} → ${destCode})`.slice(
          0,
          200,
        ),
        details: `${timing}${durationLabel} · Class ${classCode}${statusText ? ` (${statusText})` : ""}`.slice(
          0,
          1200,
        ),
        amountMinor,
        currency: "INR",
        scope: "person",
        taxesIncluded: true,
        availability: avail,
        retrievedAt,
        expiresAt,
        ...(durationMinutes ? { durationMinutes } : {}),
        url: primaryLink,
        sourceType: "live",
      });

      if (parsed.success) normalized.push(parsed.data);
    }
  }

  return normalized;
}

/**
 * Searches Indian Railways trains via IRCTC RapidAPI when configured,
 * with a 5-minute in-memory cache and verified IRCTC/ConfirmTkt station-pair
 * deep links + last-mile transfer context when API keys are absent or fail.
 */
export async function searchTrains(
  rawInput: Trip,
  options?: { signal?: AbortSignal },
): Promise<Result> {
  const input = trip.parse(rawInput);
  const hubs = resolveTransitHubs(input.origin, input.destination);
  const deepLinks = buildTrainDeepLinks(input, hubs);
  const primaryLink = deepLinks[0]?.url ?? handoff.trains;
  const guidance = buildTrainGuidance(hubs);

  const origCode = hubs.originStation?.code;
  const destCode = hubs.destStation?.code;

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

  const hasIrctc = Boolean(
    process.env.RAPIDAPI_KEY && process.env.IRCTC_RAPIDAPI_HOST,
  );
  if (!hasIrctc || input.currency !== "INR") {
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

  const cacheKey = `irctc:${origCode}:${destCode}:${input.start}`;
  const cached = trainCache.get(cacheKey);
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
  if (cached) trainCache.delete(cacheKey);

  try {
    const offers = await fetchIrctcTrains(
      input,
      origCode,
      destCode,
      primaryLink,
      options?.signal,
    );
    trainCache.set(cacheKey, {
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
    return {
      offers: [],
      providersUnavailable: 1,
      link: primaryLink,
      hubs,
      deepLinks,
      guidance,
      mode: "fallback",
    };
  }
}
