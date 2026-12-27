import type { CSSProperties } from "react";

export type DestinationPhotoVariant =
  | "sikkim"
  | "goa"
  | "meghalaya"
  | "ladakh"
  | "unknown";

const SPRITE_POSITIONS: Record<
  "card" | "hero",
  Record<Exclude<DestinationPhotoVariant, "unknown">, string>
> = {
  card: {
    sikkim: "0% 0%",
    goa: "100% 0%",
    meghalaya: "0% 100%",
    ladakh: "100% 100%",
  },
  hero: {
    sikkim: "0% 16%",
    goa: "100% 16%",
    meghalaya: "0% 84%",
    ladakh: "100% 84%",
  },
};

const LADAKH_TOKENS = [
  "ladakh",
  "leh",
  "nubra",
  "pangong",
  "spiti",
  "kaza",
  "uttarakhand",
  "rishikesh",
  "nainital",
  "auli",
  "mussoorie",
  "kashmir",
  "srinagar",
  "gulmarg",
  "pahalgam",
  "sonamarg",
  "zanskar",
];

const SIKKIM_TOKENS = [
  "sikkim",
  "gangtok",
  "lachung",
  "lachen",
  "pelling",
  "nathula",
  "darjeeling",
  "kalimpong",
  "arunachal",
  "tawang",
  "ziro",
  "himachal",
  "manali",
  "shimla",
  "kasol",
  "dharamshala",
  "mcleod",
  "bir",
];

const GOA_TOKENS = [
  "goa",
  "panaji",
  "palolem",
  "anjuna",
  "andaman",
  "havelock",
  "port blair",
  "kerala",
  "kochi",
  "alleppey",
  "alappuzha",
  "varkala",
  "kovalam",
  "gokarna",
  "pondicherry",
  "puducherry",
];

const MEGHALAYA_TOKENS = [
  "meghalaya",
  "shillong",
  "cherrapunji",
  "sohra",
  "dawki",
  "mawlynnong",
  "nongriat",
  "coorg",
  "kodagu",
  "madikeri",
  "wayanad",
  "munnar",
];

function includesAny(haystack: string, tokens: readonly string[]): boolean {
  return tokens.some((token) => haystack.includes(token));
}

/**
 * Maps an Indian destination slug, name, or state string to a matching
 * crop from `/prototype/photos.png` (2×2 destination sprite) or `"unknown"`
 * for the emerald-forest gradient fallback.
 */
export function resolveDestinationPhotoVariant(
  primary?: string | null,
  secondary?: string | null,
): DestinationPhotoVariant {
  const text = `${primary ?? ""} ${secondary ?? ""}`.toLowerCase();
  if (!text.trim()) return "unknown";
  if (includesAny(text, MEGHALAYA_TOKENS)) return "meghalaya";
  if (includesAny(text, GOA_TOKENS)) return "goa";
  if (includesAny(text, LADAKH_TOKENS)) return "ladakh";
  if (includesAny(text, SIKKIM_TOKENS)) return "sikkim";
  return "unknown";
}

/**
 * Returns inline background CSS properties for rendering the destination
 * backdrop from `/prototype/photos.png` or the prototype's forest gradient.
 */
export function getDestinationBackdropStyle(
  variant: DestinationPhotoVariant,
  mode: "card" | "hero" = "card",
): CSSProperties {
  if (variant === "unknown") {
    return {
      backgroundImage:
        "radial-gradient(ellipse at 15% 20%, rgba(103, 185, 154, 0.42), transparent 70%), linear-gradient(140deg, #285d4b, #123f36)",
    };
  }

  return {
    backgroundImage: "var(--photos, url(/prototype/photos.png))",
    backgroundRepeat: "no-repeat",
    backgroundPosition: SPRITE_POSITIONS[mode][variant],
    ...(mode === "card" ? { backgroundSize: "200% 200%" } : {}),
  };
}
