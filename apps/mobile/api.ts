import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { openDatabaseSync } from "expo-sqlite";

const rawWeb = process.env.EXPO_PUBLIC_WEB_URL || "";
const rawSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
const rawSupabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";

export const web = rawWeb.replace(/\/$/, "");
export const hasBackendConfig = Boolean(web);
export const hasAuthConfig = Boolean(rawSupabaseUrl && rawSupabaseKey);

export const auth = createClient(
  rawSupabaseUrl || "https://placeholder.supabase.co",
  rawSupabaseKey || "placeholder-publishable-key",
  {
    auth: {
      storage: {
        getItem: SecureStore.getItemAsync,
        setItem: SecureStore.setItemAsync,
        removeItem: SecureStore.deleteItemAsync,
      },
      persistSession: true,
      detectSessionInUrl: false,
      autoRefreshToken: true,
    },
  },
).auth;

const db = openDatabaseSync("trips.db");
db.execSync(
  "create table if not exists cache(user text,key text,value text,primary key(user,key))",
);

export function store(user: string, key: string, value: unknown) {
  db.runSync(
    "insert or replace into cache values(?,?,?)",
    user,
    key,
    JSON.stringify(value),
  );
}

export function read<T = unknown>(user: string, key: string): T | null {
  const row = db.getFirstSync<{ value: string }>(
    "select value from cache where user=? and key=?",
    user,
    key,
  );
  if (!row) return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

export async function api<T = unknown>(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET",
  body?: unknown,
): Promise<T> {
  if (!web) {
    throw new Error(
      "EXPO_PUBLIC_WEB_URL is not configured. Set it in your environment or GitHub Secrets.",
    );
  }
  const token = (await auth.getSession()).data.session?.access_token;
  const cleanPath = path.replace(/^\/+/, "");
  const result = await fetch(`${web}/api/v1/${cleanPath}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
  });
  const text = await result.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  if (!result.ok) {
    const msg =
      typeof data.error === "string" && data.error
        ? data.error
        : `Request failed (${result.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export type Story = {
  id: string;
  author_id?: string;
  community?: string | null;
  post_type?: string;
  flair?: string | null;
  pinned?: boolean;
  title: string;
  destination: string;
  origin?: string | null;
  description: string;
  duration_days?: number | null;
  budget_per_person?: number | null;
  currency?: string;
  rating?: number | null;
  travel_group?: string | null;
  transport_modes?: string[];
  recommendations?: string | null;
  things_to_avoid?: string | null;
  tags?: string[];
  published_at?: string | null;
  content_version?: number;
  source_url?: string | null;
  reddit_thread_id?: string | null;
  profiles?: { display_name?: string; username?: string } | null;
  post_media: { id?: string; position?: number; url: string }[];
  reddit_story_sources?: {
    subreddit: string;
    url: string;
    posted_on?: string | null;
    replies?: { url: string; summary: string }[];
  } | null;
  extras?: {
    days?: string[];
    expenses?: {
      label: string;
      amount: number;
      scope: string;
      estimated?: boolean;
    }[];
  };
};

export type HubTransportStop = {
  code: string;
  name: string;
  distanceKm: number;
  driveMinutes: number;
};

export type DestinationHub = {
  slug: string;
  name: string;
  state: string;
  aliases: string[];
  nearestAirports: HubTransportStop[];
  nearestStations: HubTransportStop[];
  permitsRequired: string | null;
  bestMonths: number[];
  avoidMonths: number[];
  avgDailyBudgetInr: number;
  summary: string;
};

export type TravelAgent = {
  id: string;
  name: string;
  slug: string;
  city: string;
  statesCovered: string[];
  verified: boolean;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  bio: string;
  ratingAvg: number;
};

export type ItineraryDay = {
  day: number;
  title: string;
  details: string;
};

export type AgentPackageWithAgent = {
  id: string;
  agentId: string;
  title: string;
  slug: string;
  destination: string;
  states: string[];
  durationDays: number;
  durationNights: number;
  priceInrMinor: number;
  priceInr: number;
  priceScope: "person" | "couple" | "group";
  minPax: number;
  maxPax: number;
  inclusions: string[];
  exclusions: string[];
  highlights: string[];
  itinerarySummary: ItineraryDay[];
  bestMonths: number[];
  customizable: boolean;
  agent: TravelAgent;
};

export type PackageInquiryWithDetails = {
  id: string;
  packageId: string;
  originCity: string;
  travelStart: string | null;
  pax: number;
  budgetInr: number | null;
  notes: string;
  status: "new" | "contacted" | "quoted" | "closed";
  createdAt: string;
  package: {
    id: string;
    title: string;
    slug: string;
    destination: string;
    durationDays: number;
    durationNights: number;
    priceInr: number;
    priceScope: "person" | "couple" | "group";
  } | null;
  agent: {
    id: string;
    name: string;
    slug: string;
    city: string;
    verified: boolean;
    whatsapp: string | null;
    email: string | null;
  } | null;
};

export type TripActivity = {
  title: string;
  start: string;
  end?: string;
  travelMinutes?: number;
  notes?: string;
};

export type TripPlan = {
  origin?: string;
  destination: string;
  start: string;
  end?: string;
  people?: number;
  budget?: number;
  scope?: "group" | "person";
  pace?: "Relaxed" | "Balanced" | "Packed";
  currency?: string;
  days: TripActivity[][];
};

export type Trip = {
  id: string;
  version?: number;
  updated_at?: string;
  plan: TripPlan;
};

export type TransportOffer = {
  id?: string;
  provider: string;
  title: string;
  details?: string;
  amountMinor?: number;
  priceInr?: number;
  currency?: string;
  url?: string;
};

export type DeepLinkChip = {
  provider: string;
  label: string;
  url: string;
};

export type AgentPackageCardItem = {
  id: string;
  slug: string;
  title: string;
  destination: string;
  durationDays: number;
  durationNights: number;
  priceInrMinor: number;
  priceInr?: number;
  priceScope: "person" | "couple" | "group";
  agentName?: string;
  verified?: boolean;
  highlights?: string[];
  agent?: { name?: string };
};

export type ChatCard =
  | {
      type: "permit_alert";
      destination?: string;
      title?: string;
      permits?: string;
      permitsRequired?: string;
      permit?: string;
      bestMonths?: string | number[];
      avgDailyBudgetInr?: number;
      note?: string;
      details?: string;
    }
  | {
      type: "flights";
      origin?: string;
      destination?: string;
      route?: string;
      originCode?: string;
      destCode?: string;
      fromCode?: string;
      toCode?: string;
      guidance?: string;
      offers?: TransportOffer[];
      deepLinks?: DeepLinkChip[];
      lastMileNote?: string;
    }
  | {
      type: "trains";
      origin?: string;
      destination?: string;
      route?: string;
      originCode?: string;
      destCode?: string;
      fromCode?: string;
      toCode?: string;
      guidance?: string;
      offers?: TransportOffer[];
      deepLinks?: DeepLinkChip[];
      lastMileNote?: string;
    }
  | {
      type: "agent_packages";
      title?: string;
      destination?: string;
      packages?: AgentPackageCardItem[];
      items?: AgentPackageCardItem[];
    }
  | {
      type: "itinerary_action";
      title?: string;
      label?: string;
      destination?: string;
      origin?: string;
      start?: string;
      end?: string;
      people?: number;
      budgetInr?: number;
      plan?: TripPlan;
    };

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | string;
  body: string;
  created_at?: string;
  cards?: ChatCard[];
  sources?: {
    tools?: string[];
    stories?: { id: string; title: string; url?: string }[];
    cards?: ChatCard[];
  };
};

export function isRedditStory(story: Story): boolean {
  return Boolean(
    story.reddit_story_sources ||
      story.source_url?.includes("reddit.com") ||
      story.reddit_thread_id,
  );
}
