export type ChatHistoryEntry = {
  role: string;
  body?: string;
  content?: string;
};

export type TripIntent = {
  origin?: string;
  destination?: string;
  days?: number;
  people: number;
  budgetInr?: number;
  startDate?: string;
  endDate?: string;
  needsFlights: boolean;
  needsTrains: boolean;
  needsPackages: boolean;
  needsItinerary: boolean;
  language: "hinglish" | "english";
};

type PlaceEntry = {
  canonical: string;
  aliases: readonly string[];
};

const DESTINATION_PLACES: readonly PlaceEntry[] = [
  { canonical: "Sikkim", aliases: ["sikkim", "north sikkim", "tsomgo", "nathula", "pelling", "lachung", "lachen", "zuluk", "namchi", "ravangla"] },
  { canonical: "Gangtok", aliases: ["gangtok"] },
  { canonical: "Darjeeling", aliases: ["darjeeling", "kalimpong", "kurseong", "mirik", "sandakphu", "lamahatta", "tinchuley"] },
  { canonical: "Meghalaya", aliases: ["meghalaya", "cherrapunji", "cherrapunjee", "sohra", "dawki", "shnongpdeng", "mawlynnong", "nongriat", "krang suri"] },
  { canonical: "Shillong", aliases: ["shillong"] },
  { canonical: "Arunachal", aliases: ["arunachal pradesh", "arunachal", "bomdila", "dirang", "ziro", "itanagar", "mechuka"] },
  { canonical: "Tawang", aliases: ["tawang"] },
  { canonical: "Goa", aliases: ["north goa", "south goa", "goa", "panaji", "panjim", "calangute", "baga", "anjuna", "palolem", "agonda", "madgaon", "margao"] },
  { canonical: "Ladakh", aliases: ["ladakh", "nubra", "pangong", "tso moriri", "hanle", "khardung la", "zanskar", "kargil", "turtuk"] },
  { canonical: "Leh", aliases: ["leh"] },
  { canonical: "Spiti", aliases: ["spiti valley", "spiti", "kaza", "tabo", "chandratal", "kalpa", "kinnaur", "langza", "chitkul"] },
  { canonical: "Manali", aliases: ["manali", "kullu", "solang", "sissu", "jibhi", "tirthan", "bir billing"] },
  { canonical: "Kasol", aliases: ["kasol", "tosh", "kheerganga", "parvati valley"] },
  { canonical: "Rishikesh", aliases: ["rishikesh", "haridwar", "dehradun", "mussoorie", "landour", "shivpuri", "auli", "uttarakhand"] },
  { canonical: "Nainital", aliases: ["nainital", "bhimtal", "almora", "mukteshwar", "ranikhet", "jim corbett", "corbett", "kathgodam", "kainchi dham"] },
  { canonical: "Kashmir", aliases: ["kashmir", "srinagar", "gulmarg", "pahalgam", "sonamarg"] },
  { canonical: "Kerala", aliases: ["kerala", "munnar", "alleppey", "alappuzha", "kochi", "cochin", "thekkady", "wayanad", "varkala", "kovalam", "trivandrum"] },
  { canonical: "Rajasthan", aliases: ["rajasthan", "jodhpur", "jaisalmer", "bikaner"] },
  { canonical: "Jaipur", aliases: ["jaipur", "pushkar"] },
  { canonical: "Udaipur", aliases: ["udaipur", "mount abu"] },
  { canonical: "Andaman", aliases: ["andaman and nicobar", "andamans", "andaman", "port blair", "havelock", "swaraj dweep", "neil island", "shaheed dweep"] },
  { canonical: "Coorg", aliases: ["coorg", "kodagu", "madikeri"] },
  { canonical: "Hampi", aliases: ["hampi", "hosapete", "hospet"] },
];

const ORIGIN_PLACES: readonly PlaceEntry[] = [
  { canonical: "Delhi", aliases: ["new delhi", "delhi", "ncr", "gurugram", "gurgaon", "noida"] },
  { canonical: "Mumbai", aliases: ["navi mumbai", "mumbai", "bombay", "thane"] },
  { canonical: "Bengaluru", aliases: ["bengaluru", "bangalore", "blr"] },
  { canonical: "Kolkata", aliases: ["kolkata", "calcutta", "howrah"] },
  { canonical: "Hyderabad", aliases: ["hyderabad", "secunderabad"] },
  { canonical: "Chennai", aliases: ["chennai", "madras"] },
  { canonical: "Pune", aliases: ["pune"] },
  { canonical: "Ahmedabad", aliases: ["ahmedabad", "gandhinagar"] },
  { canonical: "Lucknow", aliases: ["lucknow"] },
  { canonical: "Guwahati", aliases: ["guwahati"] },
  { canonical: "Chandigarh", aliases: ["chandigarh", "mohali", "panchkula"] },
];

type PlaceMatch = {
  canonical: string;
  alias: string;
  index: number;
  end: number;
  kind: "origin" | "destination";
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findMatches(
  text: string,
  entries: readonly PlaceEntry[],
  kind: "origin" | "destination",
): PlaceMatch[] {
  const flat: { canonical: string; alias: string }[] = [];
  for (const entry of entries) {
    for (const alias of entry.aliases) {
      flat.push({ canonical: entry.canonical, alias });
    }
  }
  flat.sort((a, b) => b.alias.length - a.alias.length);

  const matches: PlaceMatch[] = [];
  const covered: [number, number][] = [];
  for (const item of flat) {
    const pattern = new RegExp(`\\b${escapeRegex(item.alias)}\\b`, "gi");
    for (const m of text.matchAll(pattern)) {
      const idx = m.index ?? -1;
      if (idx < 0) continue;
      const end = idx + m[0].length;
      if (covered.some(([s, e]) => idx < e && end > s)) continue;
      covered.push([idx, end]);
      matches.push({
        canonical: item.canonical,
        alias: item.alias,
        index: idx,
        end,
        kind,
      });
    }
  }
  return matches.sort((a, b) => a.index - b.index);
}

function extractPlaces(text: string): { origin?: string; destination?: string } {
  const origMatches = findMatches(text, ORIGIN_PLACES, "origin");
  const destMatches = findMatches(text, DESTINATION_PLACES, "destination");
  const all = [...origMatches, ...destMatches].sort((a, b) => a.index - b.index);
  if (all.length === 0) return {};

  let origin: string | undefined;
  let destination: string | undefined;

  // Check explicit "X se Y", "from X to Y", "X to Y", "X -> Y" patterns first
  const routePattern =
    /\b(?:from\s+)?([a-z][a-z\s]{1,24}?)\s+(?:se|to|->|→)\s+([a-z][a-z\s]{1,24}?)\b/gi;
  for (const m of text.matchAll(routePattern)) {
    const leftRaw = m[1]?.trim().toLowerCase() ?? "";
    const rightRaw = m[2]?.trim().toLowerCase() ?? "";
    const leftOrig = origMatches.find((p) => leftRaw.endsWith(p.alias));
    const leftDest = destMatches.find((p) => leftRaw.endsWith(p.alias));
    const rightDest = destMatches.find((p) => rightRaw.startsWith(p.alias));
    const rightOrig = origMatches.find((p) => rightRaw.startsWith(p.alias));
    if ((leftOrig || leftDest) && (rightDest || rightOrig)) {
      origin = (leftOrig ?? leftDest)?.canonical;
      destination = (rightDest ?? rightOrig)?.canonical;
      break;
    }
  }

  // Check standalone "from <place>" / "<place> se" / "ex <place>"
  if (!origin) {
    for (const p of [...origMatches, ...destMatches]) {
      const before = text.slice(Math.max(0, p.index - 12), p.index).toLowerCase();
      const after = text.slice(p.end, p.end + 8).toLowerCase();
      if (/\b(?:from|ex|leaving|departing)[-\s]*$/.test(before) || /^\s+se\b/.test(after)) {
        origin = p.canonical;
        break;
      }
    }
  }

  if (!destination) {
    const destCandidate = destMatches.find((d) => d.canonical !== origin);
    if (destCandidate) {
      destination = destCandidate.canonical;
    } else if (origMatches.length >= 2) {
      origin ??= origMatches[0].canonical;
      destination = origMatches[1].canonical;
    } else if (!origin && origMatches.length === 1) {
      // Single metro city mentioned without a tourist destination
      destination = origMatches[0].canonical;
    }
  }

  if (!origin && destination) {
    const origCandidate = origMatches.find((o) => o.canonical !== destination);
    if (origCandidate) origin = origCandidate.canonical;
  }

  return { origin, destination };
}

const HINDI_DAYS: Record<string, number> = {
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  chaar: 4,
  paanch: 5,
  panch: 5,
  chhe: 6,
  che: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
};

function extractDays(text: string): number | undefined {
  const dnMatch = /\b(\d{1,2})\s*d\s*\/?\s*\d{1,2}\s*n\b/i.exec(text);
  if (dnMatch) {
    const val = Number(dnMatch[1]);
    if (val >= 1 && val <= 30) return val;
  }

  const nightsDaysMatch =
    /\b\d{1,2}\s*nights?\s*(?:and|,|\/)?\s*(\d{1,2})\s*days?\b/i.exec(text);
  if (nightsDaysMatch) {
    const val = Number(nightsDaysMatch[1]);
    if (val >= 1 && val <= 30) return val;
  }

  const numericDays = /\b(\d{1,2})(?:\s*-\s*\d{1,2})?\s*(?:days?|din)\b/i.exec(text);
  if (numericDays) {
    const val = Number(numericDays[1]);
    if (val >= 1 && val <= 30) return val;
  }

  const weeksMatch = /\b(\d)\s*weeks?\b/i.exec(text);
  if (weeksMatch) {
    return Math.min(30, Number(weeksMatch[1]) * 7);
  }

  const nightsOnly = /\b(\d{1,2})\s*nights?\b/i.exec(text);
  if (nightsOnly) {
    const val = Number(nightsOnly[1]) + 1;
    if (val >= 1 && val <= 30) return val;
  }

  if (/\b(?:do[-\s]+teen|2[-\s]+3)\s*(?:din|days?)\b/i.test(text)) return 3;
  if (/\b(?:ek[-\s]+do|1[-\s]+2)\s*(?:din|days?)\b/i.test(text)) return 2;
  if (/\b(?:teen[-\s]+chaa?r|3[-\s]+4)\s*(?:din|days?)\b/i.test(text)) return 4;
  if (/\b(?:chaa?r[-\s]+paa?nch|4[-\s]+5)\s*(?:din|days?)\b/i.test(text)) return 5;

  const hindiWordMatch =
    /\b(ek|do|teen|chaa?r|paa?nch|chhe|che|saat|aath|nau|das)\s*(?:din|days?)\b/i.exec(
      text,
    );
  if (hindiWordMatch) {
    return HINDI_DAYS[hindiWordMatch[1].toLowerCase()];
  }

  if (/\bweekend\b/i.test(text)) return 3;
  return undefined;
}

function extractPeople(text: string): number | undefined {
  if (/\b(?:solo|akele|akela|akeli|alone)\b/i.test(text)) return 1;
  if (/\b(?:couple|honeymoon)\b/i.test(text)) return 2;

  const numMatch =
    /\b(\d{1,2})\s*(?:people|persons?|pax|travellers?|travelers?|adults?|friends?|dost|log|members?|jano)\b/i.exec(
      text,
    );
  if (numMatch) {
    const n = Number(numMatch[1]);
    if (n >= 1 && n <= 40) return n;
  }

  const groupMatch = /\b(?:group|family)\s+of\s+(\d{1,2})\b/i.exec(text);
  if (groupMatch) {
    const n = Number(groupMatch[1]);
    if (n >= 1 && n <= 40) return n;
  }

  const hindiPeople =
    /\b(do|teen|chaa?r|paa?nch|chhe|che)\s*(?:log|dost|friends?|people)\b/i.exec(
      text,
    );
  if (hindiPeople) {
    return HINDI_DAYS[hindiPeople[1].toLowerCase()];
  }

  return undefined;
}

function extractBudgetInr(text: string): number | undefined {
  const unitPatterns: [RegExp, number][] = [
    [/\b(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?)\b/i, 100_000],
    [/\b(\d+(?:\.\d+)?)\s*k\b/i, 1_000],
    [/\b(\d+(?:\.\d+)?)\s*hazaa?r\b/i, 1_000],
  ];
  for (const [regex, mult] of unitPatterns) {
    const m = regex.exec(text);
    if (m) {
      const value = Math.round(Number(m[1]) * mult);
      if (Number.isFinite(value) && value >= 500) return value;
    }
  }

  const currencyPattern =
    /(?:₹|rs\.?|inr)\s*(\d[\d,]{2,8})/i.exec(text) ??
    /\b(?:budget|under|within|around|max|approx)\s*(?:of|is|hai|:)?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]{3,8})\b/i.exec(
      text,
    ) ??
    /\b(\d[\d,]{3,8})\s*(?:rupees?|inr|ka budget|budget)\b/i.exec(text);

  if (currencyPattern) {
    const value = Number(currencyPattern[1].replaceAll(",", ""));
    if (Number.isFinite(value) && value >= 500) return value;
  }

  return undefined;
}

function extractDates(text: string): { startDate?: string; endDate?: string } {
  const matches = [...text.matchAll(/\b(20\d{2}-\d{2}-\d{2})\b/g)].map(
    (m) => m[1],
  );
  if (matches.length === 0) return {};
  if (matches.length === 1) return { startDate: matches[0] };
  const [first, second] = matches;
  return first <= second
    ? { startDate: first, endDate: second }
    : { startDate: second, endDate: first };
}

function detectLanguage(text: string): "hinglish" | "english" {
  const hinglishPattern =
    /\b(se|ke liye|jana|jaana|hai|hain|din|kitna|kitne|kaun|kaha|kahan|kaise|batao|bata|dikhao|chahiye|karna|hoga|mein|aur|ya|sasta|dost|log|akele|akela|hazaa?r|ghumne|ghoomne|safar|bhai|yaar|hum|namaste|kya|haal|mujhe|mera|meri|mere|kidhar|kab|chalo|toh|kuch|accha|achha|mast)\b/i;
  return hinglishPattern.test(text) ? "hinglish" : "english";
}

function isOriginPlaceCanonical(canonical: string): boolean {
  return ORIGIN_PLACES.some((entry) => entry.canonical === canonical);
}

function hasExplicitDestinationCue(text: string): boolean {
  return /\b(?:to|in|for|visit|explore|trip|plan|jaana|jana|destination)\b|->|→/i.test(
    text,
  );
}

function computeEndDate(startIso: string, days: number): string {
  const ms = Date.parse(`${startIso}T00:00:00Z`);
  if (!Number.isFinite(ms)) return startIso;
  return new Date(ms + Math.max(days - 1, 0) * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/**
 * Extracts structured travel slots and intent flags deterministically from an
 * English or Hinglish user question and recent conversation history.
 */
export function extractTripIntent(
  question: string,
  history: readonly ChatHistoryEntry[] = [],
): TripIntent {
  const q = question.trim();
  const places = extractPlaces(q);
  let origin = places.origin;
  let destination = places.destination;
  let days = extractDays(q);
  let people = extractPeople(q);
  let budgetInr = extractBudgetInr(q);
  let { startDate, endDate } = extractDates(q);

  // Inherit missing slots from recent history turns (newest first)
  const recentHistory = [...history].slice(-6).reverse();
  let historyDestination: string | undefined;
  for (const item of recentHistory) {
    if (item.role !== "user") continue;
    const text = (item.body ?? item.content ?? "").trim();
    if (!text) continue;

    const prevPlaces = extractPlaces(text);
    if (!historyDestination && prevPlaces.destination) {
      historyDestination = prevPlaces.destination;
    }

    if (!destination || !origin) {
      if (!destination && prevPlaces.destination) {
        destination = prevPlaces.destination;
      }
      if (!origin && prevPlaces.origin && prevPlaces.origin !== destination) {
        origin = prevPlaces.origin;
      }
    }
    if (days === undefined) days = extractDays(text);
    if (people === undefined) people = extractPeople(text);
    if (budgetInr === undefined) budgetInr = extractBudgetInr(text);
    if (!startDate) {
      const prevDates = extractDates(text);
      if (prevDates.startDate) {
        startDate = prevDates.startDate;
        endDate ??= prevDates.endDate;
      }
    }
  }

  // If user replied with just a metro city (e.g. "Delhi") after already naming
  // a destination in history, treat that metro reply as the origin city.
  if (
    !places.origin &&
    places.destination &&
    historyDestination &&
    historyDestination !== places.destination &&
    isOriginPlaceCanonical(places.destination) &&
    !hasExplicitDestinationCue(q)
  ) {
    origin = places.destination;
    destination = historyDestination;
  }

  if (startDate && !endDate && days) {
    endDate = computeEndDate(startDate, days);
  } else if (startDate && endDate && days === undefined) {
    const diffDays =
      Math.round(
        (Date.parse(`${endDate}T00:00:00Z`) -
          Date.parse(`${startDate}T00:00:00Z`)) /
          86_400_000,
      ) + 1;
    if (diffDays >= 1 && diffDays <= 30) days = diffDays;
  }

  const explicitFlights =
    /\b(flight|flights|fly|airport|airfare|airline|plane|indigo|air india|akasa)\b/i.test(
      q,
    );
  const explicitTrains =
    /\b(train|trains|rail|railway|irctc|rajdhani|shatabdi|vande bharat|sleeper|3a|2a|station)\b/i.test(
      q,
    );
  const explicitPackages =
    /\b(package|packages|tour|agent|agency|operator|guided|customi[sz]ed)\b/i.test(
      q,
    );
  const explicitItinerary =
    /\b(itinerary|plan|schedule|day[- ]by[- ]day|din|days?|nights?|trip|jana|jaana|ghumne|ghoomne|visit|travel|budget)\b/i.test(
      q,
    );
  const pureInfoQuery =
    /\b(weather|temperature|forecast|mausam|permit|permits|ilp|pap|story|stories|reddit)\b/i.test(
      q,
    ) &&
    !explicitFlights &&
    !explicitTrains &&
    !explicitPackages &&
    !explicitItinerary;

  const isGeneralTripPlan = Boolean(destination) && !pureInfoQuery;
  const transitModeFocused = explicitFlights !== explicitTrains;

  const needsFlights =
    explicitFlights || (isGeneralTripPlan && !transitModeFocused);
  const needsTrains =
    explicitTrains || (isGeneralTripPlan && !transitModeFocused);
  const needsPackages = explicitPackages || isGeneralTripPlan;
  const needsItinerary = explicitItinerary || isGeneralTripPlan;

  return {
    ...(origin ? { origin } : {}),
    ...(destination ? { destination } : {}),
    ...(days !== undefined ? { days } : {}),
    people: people ?? 2,
    ...(budgetInr !== undefined ? { budgetInr } : {}),
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
    needsFlights,
    needsTrains,
    needsPackages,
    needsItinerary,
    language: detectLanguage(q),
  };
}
