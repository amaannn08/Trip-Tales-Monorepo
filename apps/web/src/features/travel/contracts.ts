import { z } from "zod";
export const categories = ["hotels", "flights", "trains", "buses"] as const;
export const category = z.enum(categories);
export const place = z.string().trim().min(2).max(100);
export const trip = z
  .object({
    origin: place,
    destination: place,
    start: z.iso.date(),
    end: z.iso.date(),
    people: z.number().int().min(1).max(40),
    rooms: z.number().int().min(1).max(20).default(1),
    currency: z.enum(["INR", "USD", "EUR", "GBP"]).default("INR"),
  })
  .refine((t) => t.start <= t.end, "Check travel dates");
export const offer = z.object({
  id: z.string().max(200),
  provider: place,
  title: z.string().max(200),
  details: z.string().max(1200),
  amountMinor: z.number().int().nonnegative(),
  currency: z.string().length(3),
  scope: z.enum(["person", "room", "group"]),
  taxesIncluded: z.boolean().nullable(),
  availability: z.enum(["available", "unknown", "unavailable"]),
  retrievedAt: z.iso.datetime({ offset: true }),
  expiresAt: z.iso.datetime({ offset: true }),
  durationMinutes: z.number().int().positive().optional(),
  url: z.url(),
  sourceType: z.enum(["live", "cached", "estimate"]),
});
export type Trip = z.infer<typeof trip>;
export type Category = z.infer<typeof category>;
export const handoff = {
  hotels: "https://www.makemytrip.com/hotels/",
  flights: "https://www.makemytrip.com/flights/",
  trains: "https://www.irctc.co.in/",
  buses: "https://www.redbus.in/",
};
export type AirportHub = {
  code: string;
  name: string;
  city: string;
  alternateCodes?: readonly string[];
};

export type StationHub = {
  code: string;
  name: string;
  city: string;
  alternateCodes?: readonly string[];
};

export type TransitHubResolution = {
  origin: string;
  destination: string;
  originAirport: AirportHub | null;
  originStation: StationHub | null;
  destAirport: AirportHub | null;
  destStation: StationHub | null;
  lastMileNote: string;
  permitsRequired: string | null;
  bestMonths: string;
  avgDailyBudgetInr: number;
  knownOrigin: boolean;
  knownDestination: boolean;
};

export const deepLink = z.object({
  provider: z.string().max(100),
  label: z.string().max(200),
  url: z.url(),
});

export type DeepLink = z.infer<typeof deepLink>;

export function validLink(input: string, hosts: readonly string[]): boolean {
  try {
    const url = new URL(input);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      hosts.includes(url.hostname)
    );
  } catch {
    return false;
  }
}

export type Result = {
  offers: z.infer<typeof offer>[];
  providersUnavailable: number;
  link: string;
  hubs?: TransitHubResolution;
  deepLinks?: DeepLink[];
  guidance?: string;
  mode?: "live" | "cached" | "fallback";
};
