export interface DestinationCommunitySpec {
  slug: string;
  hubSlug: string;
  knowledgePlaceSlugs: string[];
  packageQuery: string;
  aliases: string[];
}

/**
 * Ordered from more specific valleys/towns to broader states so destinations
 * like "Spiti Valley, Himachal Pradesh" resolve to "spiti" instead of "himachal".
 */
export const DESTINATION_COMMUNITY_SPECS: readonly DestinationCommunitySpec[] = [
  {
    slug: "spiti",
    hubSlug: "spiti-valley",
    knowledgePlaceSlugs: ["spiti-valley", "chandratal"],
    packageQuery: "spiti",
    aliases: [
      "spiti",
      "spiti valley",
      "kaza",
      "key monastery",
      "tabo",
      "chandratal",
      "chandra taal",
      "langza",
      "kibber",
      "komic",
      "hikkim",
      "pin valley",
      "kunzum",
      "kalpa",
      "chitkul",
    ],
  },
  {
    slug: "ladakh",
    hubSlug: "ladakh",
    knowledgePlaceSlugs: ["ladakh", "nubra-valley", "pangong-tso"],
    packageQuery: "ladakh",
    aliases: [
      "ladakh",
      "leh",
      "nubra",
      "nubra valley",
      "pangong",
      "pangong tso",
      "tso moriri",
      "khardung la",
      "hanle",
      "zanskar",
      "kargil",
      "turtuk",
      "hunder",
      "diskit",
    ],
  },
  {
    slug: "darjeeling",
    hubSlug: "darjeeling",
    knowledgePlaceSlugs: ["darjeeling", "tiger-hill"],
    packageQuery: "darjeeling",
    aliases: [
      "darjeeling",
      "kurseong",
      "kalimpong",
      "tiger hill",
      "sandakphu",
      "mirik",
      "batasia",
      "ghoom",
      "ghum",
      "lamahatta",
    ],
  },
  {
    slug: "sikkim",
    hubSlug: "sikkim",
    knowledgePlaceSlugs: [
      "sikkim",
      "gangtok",
      "nathula-pass",
      "north-sikkim",
      "pelling",
    ],
    packageQuery: "sikkim",
    aliases: [
      "sikkim",
      "gangtok",
      "lachung",
      "lachen",
      "pelling",
      "yumthang",
      "nathula",
      "nathu la",
      "nathula pass",
      "gurudongmar",
      "tsomgo",
      "changu",
      "namchi",
      "ravangla",
      "north sikkim",
      "east sikkim",
      "west sikkim",
      "zero point",
    ],
  },
  {
    slug: "meghalaya",
    hubSlug: "meghalaya",
    knowledgePlaceSlugs: ["meghalaya", "dawki", "sohra"],
    packageQuery: "meghalaya",
    aliases: [
      "meghalaya",
      "shillong",
      "cherrapunji",
      "sohra",
      "dawki",
      "umngot",
      "mawlynnong",
      "nongriat",
      "laitlum",
      "shnongpdeng",
      "krang suri",
      "wei sawdong",
      "umiam",
    ],
  },
  {
    slug: "arunachal",
    hubSlug: "arunachal-pradesh",
    knowledgePlaceSlugs: ["arunachal-pradesh", "tawang", "ziro"],
    packageQuery: "arunachal",
    aliases: [
      "arunachal",
      "arunachal pradesh",
      "tawang",
      "ziro",
      "ziro valley",
      "dirang",
      "bomdila",
      "mechuka",
      "menchuka",
      "anini",
      "sela pass",
      "bumla",
      "bum la",
      "sangti",
      "bhalukpong",
    ],
  },
  {
    slug: "goa",
    hubSlug: "goa",
    knowledgePlaceSlugs: ["goa", "old-goa"],
    packageQuery: "goa",
    aliases: [
      "goa",
      "north goa",
      "south goa",
      "panaji",
      "panjim",
      "palolem",
      "anjuna",
      "agonda",
      "baga",
      "calangute",
      "old goa",
      "fontainhas",
      "arambol",
      "vagator",
      "candolim",
    ],
  },
  {
    slug: "himachal",
    hubSlug: "himachal",
    knowledgePlaceSlugs: [
      "himachal-pradesh",
      "manali",
      "shimla",
      "kasol",
      "jibhi",
      "bir-billing",
    ],
    packageQuery: "himachal",
    aliases: [
      "himachal",
      "himachal pradesh",
      "manali",
      "old manali",
      "shimla",
      "simla",
      "dharamshala",
      "mcleodganj",
      "dharamkot",
      "kasol",
      "parvati valley",
      "tosh",
      "kheerganga",
      "jibhi",
      "tirthan",
      "shoja",
      "sainj",
      "bir",
      "billing",
      "bir billing",
      "dalhousie",
      "koksar",
      "sissu",
      "triund",
    ],
  },
  {
    slug: "uttarakhand",
    hubSlug: "uttarakhand",
    knowledgePlaceSlugs: [
      "uttarakhand",
      "rishikesh",
      "nainital",
      "valley-of-flowers",
      "auli",
    ],
    packageQuery: "uttarakhand",
    aliases: [
      "uttarakhand",
      "rishikesh",
      "nainital",
      "mussoorie",
      "auli",
      "kedarnath",
      "badrinath",
      "chopta",
      "munsiyari",
      "valley of flowers",
      "hemkund",
      "ghangaria",
      "jim corbett",
      "kainchi dham",
      "joshimath",
      "haridwar",
      "dehradun",
    ],
  },
  {
    slug: "kashmir",
    hubSlug: "kashmir",
    knowledgePlaceSlugs: [
      "kashmir",
      "srinagar",
      "gulmarg",
      "pahalgam",
      "sonamarg",
    ],
    packageQuery: "kashmir",
    aliases: [
      "kashmir",
      "jammu and kashmir",
      "srinagar",
      "gulmarg",
      "pahalgam",
      "sonamarg",
      "sonmarg",
      "dal lake",
      "nigeen lake",
      "gurez",
      "doodhpathri",
      "aru valley",
      "betaab valley",
    ],
  },
  {
    slug: "kerala",
    hubSlug: "kerala",
    knowledgePlaceSlugs: ["kerala", "munnar", "alleppey", "varkala", "kochi"],
    packageQuery: "kerala",
    aliases: [
      "kerala",
      "kochi",
      "cochin",
      "fort kochi",
      "munnar",
      "alleppey",
      "alappuzha",
      "thekkady",
      "wayanad",
      "varkala",
      "kovalam",
      "kumarakom",
      "vagamon",
      "kolukkumalai",
    ],
  },
  {
    slug: "rajasthan",
    hubSlug: "rajasthan",
    knowledgePlaceSlugs: [
      "rajasthan",
      "jaipur",
      "udaipur",
      "jaisalmer",
      "jodhpur",
    ],
    packageQuery: "rajasthan",
    aliases: [
      "rajasthan",
      "jaipur",
      "udaipur",
      "jodhpur",
      "jaisalmer",
      "pushkar",
      "bikaner",
      "ranthambore",
      "mount abu",
      "jawai",
      "kumbhalgarh",
      "longewala",
    ],
  },
  {
    slug: "andaman",
    hubSlug: "andaman",
    knowledgePlaceSlugs: ["andaman", "port-blair", "havelock", "neil-island"],
    packageQuery: "andaman",
    aliases: [
      "andaman",
      "andamans",
      "andaman and nicobar",
      "andaman nicobar",
      "port blair",
      "sri vijaya puram",
      "havelock",
      "swaraj dweep",
      "neil island",
      "shaheed dweep",
      "baratang",
      "diglipur",
      "radhanagar",
    ],
  },
  {
    slug: "hampi",
    hubSlug: "hampi",
    knowledgePlaceSlugs: ["hampi"],
    packageQuery: "hampi",
    aliases: [
      "hampi",
      "hospet",
      "hosapete",
      "anegundi",
      "badami",
      "vijayanagara",
    ],
  },
  {
    slug: "coorg",
    hubSlug: "coorg",
    knowledgePlaceSlugs: ["coorg"],
    packageQuery: "coorg",
    aliases: [
      "coorg",
      "kodagu",
      "madikeri",
      "kushalnagar",
      "virajpet",
      "kabini",
      "talacauvery",
      "bylakuppe",
    ],
  },
  {
    slug: "gokarna",
    hubSlug: "gokarna",
    knowledgePlaceSlugs: ["gokarna"],
    packageQuery: "gokarna",
    aliases: [
      "gokarna",
      "kudle",
      "om beach",
      "half moon beach",
      "paradise beach",
    ],
  },
  {
    slug: "varanasi",
    hubSlug: "varanasi",
    knowledgePlaceSlugs: ["varanasi"],
    packageQuery: "varanasi",
    aliases: [
      "varanasi",
      "banaras",
      "benares",
      "kashi",
      "sarnath",
      "assi ghat",
    ],
  },
  {
    slug: "puri",
    hubSlug: "puri",
    knowledgePlaceSlugs: ["puri"],
    packageQuery: "puri",
    aliases: ["puri", "konark", "chilika", "jagannath"],
  },
  {
    slug: "amritsar",
    hubSlug: "amritsar",
    knowledgePlaceSlugs: ["amritsar"],
    packageQuery: "amritsar",
    aliases: ["amritsar", "golden temple", "harmandir", "wagah", "attari"],
  },
  {
    slug: "kutch",
    hubSlug: "kutch",
    knowledgePlaceSlugs: ["kutch"],
    packageQuery: "kutch",
    aliases: [
      "kutch",
      "rann of kutch",
      "white rann",
      "bhuj",
      "dholavira",
      "mandvi",
      "rann utsav",
    ],
  },
  {
    slug: "pondicherry",
    hubSlug: "pondicherry",
    knowledgePlaceSlugs: ["pondicherry"],
    packageQuery: "pondicherry",
    aliases: [
      "pondicherry",
      "puducherry",
      "pondy",
      "auroville",
      "white town",
    ],
  },
];

export const DESTINATION_COMMUNITY_SLUGS = new Set(
  DESTINATION_COMMUNITY_SPECS.map((spec) => spec.slug),
);

const INDIA_FALLBACK_TERMS = [
  "india",
  "delhi",
  "new delhi",
  "mumbai",
  "bengaluru",
  "bangalore",
  "chennai",
  "kolkata",
  "hyderabad",
  "pune",
  "gujarat",
  "assam",
  "kaziranga",
  "majuli",
  "guwahati",
  "vizag",
  "visakhapatnam",
  "odisha",
  "maharashtra",
  "madhya pradesh",
  "tamil nadu",
  "karnataka",
  "ooty",
  "kodaikanal",
  "chikmagalur",
  "lakshadweep",
  "nagaland",
  "mizoram",
  "manipur",
  "tripura",
];

export function normalizeDestinationText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function containsAlias(normalizedHaystack: string, alias: string): boolean {
  if (!normalizedHaystack || !alias) return false;
  return ` ${normalizedHaystack} `.includes(` ${alias} `);
}

/**
 * Finds the matching destination community specification for a community slug,
 * hub slug, or place alias (e.g. "arunachal-pradesh" -> arunachal, "gangtok" -> sikkim).
 */
export function getDestinationSpec(
  slugOrAlias: string | null | undefined,
): DestinationCommunitySpec | null {
  if (!slugOrAlias) return null;
  const raw = slugOrAlias.trim().toLowerCase();
  const normalized = normalizeDestinationText(raw);
  if (!normalized) return null;

  for (const spec of DESTINATION_COMMUNITY_SPECS) {
    if (spec.slug === raw || spec.hubSlug === raw) return spec;
  }
  for (const spec of DESTINATION_COMMUNITY_SPECS) {
    if (spec.aliases.some((alias) => containsAlias(normalized, alias))) {
      return spec;
    }
  }
  return null;
}

/**
 * Resolves a destination string (or optional title/tags) to its community slug
 * (e.g. "Gangtok" -> "sikkim", "Arunachal Pradesh" -> "arunachal", "Goa" -> "goa").
 */
export function resolveCommunitySlug(
  destination: string | null | undefined,
  options?: {
    title?: string | null;
    tags?: string[] | null;
    fallbackIndia?: boolean;
  },
): string | null {
  const fromDestination = getDestinationSpec(destination);
  if (fromDestination) return fromDestination.slug;

  const secondaryText = normalizeDestinationText(
    [options?.title ?? "", ...(options?.tags ?? [])].join(" "),
  );
  if (secondaryText) {
    for (const spec of DESTINATION_COMMUNITY_SPECS) {
      if (spec.aliases.some((alias) => containsAlias(secondaryText, alias))) {
        return spec.slug;
      }
    }
  }

  if (options?.fallbackIndia) {
    const combined = normalizeDestinationText(
      [destination ?? "", options?.title ?? "", ...(options?.tags ?? [])].join(
        " ",
      ),
    );
    if (INDIA_FALLBACK_TERMS.some((term) => containsAlias(combined, term))) {
      return "indiatravel";
    }
  }

  return null;
}

/**
 * Resolves a community slug or destination alias to its canonical `destination_hubs.slug`
 * (e.g. "arunachal" -> "arunachal-pradesh", "spiti" -> "spiti-valley", "gangtok" -> "sikkim").
 */
export function resolveHubSlug(slugOrAlias: string): string {
  const raw = slugOrAlias.trim().toLowerCase();
  const spec = getDestinationSpec(raw);
  return spec ? spec.hubSlug : raw;
}

export function matchesCommunityDestination(
  communitySlug: string,
  destination: string | null | undefined,
  title?: string | null,
  tags?: string[] | null,
): boolean {
  return (
    resolveCommunitySlug(destination, { title, tags }) ===
    communitySlug.trim().toLowerCase()
  );
}
