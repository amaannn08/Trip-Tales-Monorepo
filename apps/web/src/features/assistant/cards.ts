import { z } from "zod";
import { deepLink, offer } from "../travel/contracts";
import { priceScopes } from "../agents/schema";

export const permitAlertCardSchema = z.object({
  type: z.literal("permit_alert"),
  destination: z.string().min(1),
  permits: z.string().min(1),
  bestMonths: z.string().min(1),
  avgDailyBudgetInr: z.number().nonnegative(),
});

export const flightsCardSchema = z.object({
  type: z.literal("flights"),
  origin: z.string().min(1),
  destination: z.string().min(1),
  originCode: z.string().optional(),
  destCode: z.string().optional(),
  guidance: z.string().optional(),
  offers: z.array(offer),
  deepLinks: z.array(deepLink),
});

export const trainsCardSchema = z.object({
  type: z.literal("trains"),
  origin: z.string().min(1),
  destination: z.string().min(1),
  originCode: z.string().optional(),
  destCode: z.string().optional(),
  guidance: z.string().optional(),
  offers: z.array(offer),
  deepLinks: z.array(deepLink),
});

export const agentPackageCardItemSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  destination: z.string().min(1),
  durationDays: z.number().int().min(1),
  durationNights: z.number().int().min(0),
  priceInrMinor: z.number().int().nonnegative(),
  priceScope: z.enum(priceScopes),
  agentName: z.string().min(1),
  verified: z.boolean(),
  highlights: z.array(z.string()),
});

export const agentPackagesCardSchema = z.object({
  type: z.literal("agent_packages"),
  destination: z.string().min(1),
  packages: z.array(agentPackageCardItemSchema),
});

export const itineraryActionCardSchema = z.object({
  type: z.literal("itinerary_action"),
  destination: z.string().min(1),
  origin: z.string().optional(),
  start: z.string().optional(),
  end: z.string().optional(),
  people: z.number().int().min(1).max(40),
  budgetInr: z.number().nonnegative().optional(),
});

export const chatCardSchema = z.discriminatedUnion("type", [
  permitAlertCardSchema,
  flightsCardSchema,
  trainsCardSchema,
  agentPackagesCardSchema,
  itineraryActionCardSchema,
]);

export const chatCardsSchema = z.array(chatCardSchema);

export type PermitAlertCard = z.infer<typeof permitAlertCardSchema>;
export type FlightsCard = z.infer<typeof flightsCardSchema>;
export type TrainsCard = z.infer<typeof trainsCardSchema>;
export type AgentPackageCardItem = z.infer<typeof agentPackageCardItemSchema>;
export type AgentPackagesCard = z.infer<typeof agentPackagesCardSchema>;
export type ItineraryActionCard = z.infer<typeof itineraryActionCardSchema>;
export type ChatCard = z.infer<typeof chatCardSchema>;

/** Parses persisted message cards JSON, silently dropping any invalid entries. */
export function parseChatCards(value: unknown): ChatCard[] {
  if (!Array.isArray(value)) return [];
  const parsed: ChatCard[] = [];
  for (const item of value) {
    const res = chatCardSchema.safeParse(item);
    if (res.success) parsed.push(res.data);
  }
  return parsed;
}
