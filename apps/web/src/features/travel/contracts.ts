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
export type Result = {
  offers: z.infer<typeof offer>[];
  providersUnavailable: number;
  link: string;
};
