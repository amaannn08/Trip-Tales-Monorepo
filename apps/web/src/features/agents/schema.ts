import { z } from "zod";

function emptyToUndefined(value: unknown) {
  if (value === "" || value === null || value === undefined) return undefined;
  return value;
}

function optionalInt(min: number, max: number) {
  return z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(min).max(max).optional(),
  );
}

const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers, and hyphens",
  );

export const priceScopes = ["person", "couple", "group"] as const;
export type PriceScope = (typeof priceScopes)[number];

export const inquiryStatuses = [
  "new",
  "contacted",
  "quoted",
  "closed",
] as const;
export type InquiryStatus = (typeof inquiryStatuses)[number];

export const itineraryDaySchema = z.object({
  day: z.coerce.number().int().min(1).max(30),
  title: z.string().trim().min(1).max(160),
  details: z.string().trim().min(1).max(1000),
});

export type ItineraryDay = z.infer<typeof itineraryDaySchema>;

export const packageSearchSchema = z.object({
  destination: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(120).optional(),
  ),
  days: optionalInt(1, 30),
  people: optionalInt(1, 40),
  maxBudgetInr: optionalInt(0, 50_000_000),
  month: optionalInt(1, 12),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(50).default(20),
  ),
});

export type PackageSearchInput = z.input<typeof packageSearchSchema>;
export type PackageSearchFilters = z.infer<typeof packageSearchSchema>;

export const createInquirySchema = z.object({
  packageId: z.uuid(),
  originCity: z.string().trim().min(2).max(120),
  travelStart: z.preprocess(emptyToUndefined, z.iso.date().optional()),
  pax: z.coerce.number().int().min(1).max(40).default(2),
  budgetInr: optionalInt(0, 50_000_000),
  notes: z.preprocess(
    (v) => (v === null || v === undefined ? "" : v),
    z.string().trim().max(2000).default(""),
  ),
  conversationId: z.preprocess(emptyToUndefined, z.uuid().optional()),
});

export type CreateInquiryInput = z.input<typeof createInquirySchema>;

export const createAgentSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugField.min(2).max(80),
  city: z.string().trim().min(2).max(80),
  statesCovered: z.array(z.string().trim().min(1).max(60)).min(1).max(36),
  verified: z.boolean().default(true),
  whatsapp: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(6).max(32).optional(),
  ),
  email: z.preprocess(emptyToUndefined, z.email().max(160).optional()),
  website: z.preprocess(
    emptyToUndefined,
    z
      .url()
      .max(255)
      .refine(
        (u) => u.startsWith("https://") || u.startsWith("http://"),
        "Website must start with http:// or https://",
      )
      .optional(),
  ),
  bio: z.preprocess(
    (v) => (v === null || v === undefined ? "" : v),
    z.string().trim().max(1000).default(""),
  ),
});

export type CreateAgentInput = z.input<typeof createAgentSchema>;

export const createPackageSchema = z
  .object({
    agentId: z.uuid(),
    title: z.string().trim().min(3).max(160),
    slug: slugField.min(2).max(100),
    destination: z.string().trim().min(2).max(120),
    states: z.array(z.string().trim().min(1).max(60)).min(1).max(20),
    durationDays: z.coerce.number().int().min(1).max(30),
    durationNights: z.coerce.number().int().min(0).max(29),
    priceInr: z.coerce.number().int().min(0).max(50_000_000),
    priceScope: z.enum(priceScopes).default("person"),
    minPax: z.coerce.number().int().min(1).max(40).default(1),
    maxPax: z.coerce.number().int().min(1).max(40).default(12),
    inclusions: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
    exclusions: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
    highlights: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
    itinerarySummary: z.array(itineraryDaySchema).max(30).default([]),
    bestMonths: z
      .array(z.coerce.number().int().min(1).max(12))
      .max(12)
      .default([]),
    customizable: z.boolean().default(true),
  })
  .refine((data) => data.maxPax >= data.minPax, {
    message: "Max travellers must be at least min travellers",
    path: ["maxPax"],
  });

export type CreatePackageInput = z.input<typeof createPackageSchema>;

export interface TravelAgent {
  id: string;
  ownerUserId: string | null;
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
  active: boolean;
  createdAt: string;
}

export interface AgentPackage {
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
  priceScope: PriceScope;
  minPax: number;
  maxPax: number;
  inclusions: string[];
  exclusions: string[];
  highlights: string[];
  itinerarySummary: ItineraryDay[];
  bestMonths: number[];
  customizable: boolean;
  active: boolean;
  createdAt: string;
}

export interface AgentPackageWithAgent extends AgentPackage {
  agent: TravelAgent;
}

export interface PackageInquiry {
  id: string;
  packageId: string;
  agentId: string;
  userId: string;
  originCity: string;
  travelStart: string | null;
  pax: number;
  budgetInrMinor: number | null;
  budgetInr: number | null;
  notes: string;
  conversationId: string | null;
  status: InquiryStatus;
  createdAt: string;
}

export interface PackageInquiryWithDetails extends PackageInquiry {
  package: {
    id: string;
    title: string;
    slug: string;
    destination: string;
    durationDays: number;
    durationNights: number;
    priceInrMinor: number;
    priceInr: number;
    priceScope: PriceScope;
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
}

export interface HubTransportStop {
  code: string;
  name: string;
  distanceKm: number;
  driveMinutes: number;
}

export interface DestinationHub {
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
  createdAt: string;
}

export const MONTH_SHORT = [
  "",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatInr(amountMinor: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amountMinor / 100));
}

export function formatMonths(months: number[]): string {
  return months
    .filter((m) => m >= 1 && m <= 12)
    .map((m) => MONTH_SHORT[m])
    .join(", ");
}

export function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}
