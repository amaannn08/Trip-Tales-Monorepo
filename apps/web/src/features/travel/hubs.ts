import type {
  AirportHub,
  StationHub,
  TransitHubResolution,
} from "./contracts";

type HubProfile = {
  id: string;
  aliases: readonly string[];
  airport: AirportHub | null;
  station: StationHub | null;
  lastMileNote: string;
  permitsRequired: string | null;
  bestMonths: string;
  avgDailyBudgetInr: number;
};

const HUBS: readonly HubProfile[] = [
  // Major Indian origin & metro cities
  {
    id: "delhi",
    aliases: [
      "delhi",
      "new delhi",
      "del",
      "ndls",
      "dli",
      "nzm",
      "anvt",
      "ncr",
      "gurgaon",
      "gurugram",
      "noida",
    ],
    airport: {
      code: "DEL",
      name: "Indira Gandhi International Airport",
      city: "New Delhi",
    },
    station: {
      code: "NDLS",
      name: "New Delhi Railway Station",
      city: "New Delhi",
      alternateCodes: ["NZM", "DLI", "ANVT"],
    },
    lastMileNote:
      "Delhi Metro Airport Express and city metro connect DEL and NDLS to central Delhi in 20–35 mins.",
    permitsRequired: null,
    bestMonths: "Oct–Mar",
    avgDailyBudgetInr: 3500,
  },
  {
    id: "mumbai",
    aliases: [
      "mumbai",
      "bombay",
      "bom",
      "csmt",
      "cst",
      "mmct",
      "bct",
      "ltt",
      "bdts",
      "thane",
      "navi mumbai",
    ],
    airport: {
      code: "BOM",
      name: "Chhatrapati Shivaji Maharaj International Airport",
      city: "Mumbai",
    },
    station: {
      code: "CSMT",
      name: "Chhatrapati Shivaji Maharaj Terminus",
      city: "Mumbai",
      alternateCodes: ["MMCT", "LTT", "BDTS"],
    },
    lastMileNote:
      "Suburban rail, Aqua Line metro, and app cabs connect BOM airport and CSMT/MMCT railheads across Mumbai.",
    permitsRequired: null,
    bestMonths: "Nov–Feb",
    avgDailyBudgetInr: 4200,
  },
  {
    id: "bengaluru",
    aliases: [
      "bengaluru",
      "bangalore",
      "blr",
      "sbc",
      "ypr",
      "smvb",
      "bengaluru city",
    ],
    airport: {
      code: "BLR",
      name: "Kempegowda International Airport",
      city: "Bengaluru",
    },
    station: {
      code: "SBC",
      name: "KSR Bengaluru City Junction",
      city: "Bengaluru",
      alternateCodes: ["YPR", "SMVB"],
    },
    lastMileNote:
      "BMTC Vayu Vajra AC buses and cabs link BLR Airport (~35 km, 60–90 mins) to central Bengaluru and SBC.",
    permitsRequired: null,
    bestMonths: "Oct–Feb",
    avgDailyBudgetInr: 3600,
  },
  {
    id: "kolkata",
    aliases: ["kolkata", "calcutta", "ccu", "hwh", "sdah", "koaa", "howrah"],
    airport: {
      code: "CCU",
      name: "Netaji Subhas Chandra Bose International Airport",
      city: "Kolkata",
    },
    station: {
      code: "HWH",
      name: "Howrah Junction",
      city: "Kolkata",
      alternateCodes: ["SDAH", "KOAA"],
    },
    lastMileNote:
      "Yellow taxis, app cabs, and Kolkata Metro link CCU Airport and HWH/SDAH stations across the city.",
    permitsRequired: null,
    bestMonths: "Oct–Feb",
    avgDailyBudgetInr: 3000,
  },
  {
    id: "hyderabad",
    aliases: ["hyderabad", "hyd", "sc", "hyb", "kcg", "secunderabad"],
    airport: {
      code: "HYD",
      name: "Rajiv Gandhi International Airport",
      city: "Hyderabad",
    },
    station: {
      code: "SC",
      name: "Secunderabad Junction",
      city: "Hyderabad",
      alternateCodes: ["HYB", "KCG"],
    },
    lastMileNote:
      "Pushpak Airport Liner buses and Outer Ring Road cabs link HYD (~30 km, 45 mins) to central Hyderabad and SC.",
    permitsRequired: null,
    bestMonths: "Oct–Feb",
    avgDailyBudgetInr: 3200,
  },
  {
    id: "chennai",
    aliases: ["chennai", "madras", "maa", "mas", "ms"],
    airport: {
      code: "MAA",
      name: "Chennai International Airport",
      city: "Chennai",
    },
    station: {
      code: "MAS",
      name: "Puratchi Thalaivar Dr. M.G. Ramachandran Central",
      city: "Chennai",
      alternateCodes: ["MS", "TBM"],
    },
    lastMileNote:
      "Chennai Metro Blue Line directly connects MAA Airport to MAS Chennai Central in ~35 mins.",
    permitsRequired: null,
    bestMonths: "Nov–Feb",
    avgDailyBudgetInr: 3200,
  },
  {
    id: "pune",
    aliases: ["pune", "pnq"],
    airport: {
      code: "PNQ",
      name: "Pune International Airport",
      city: "Pune",
    },
    station: {
      code: "PUNE",
      name: "Pune Junction",
      city: "Pune",
    },
    lastMileNote:
      "PNQ Lohegaon Airport is ~10 km (25–35 mins) from Pune Junction and central neighbourhoods.",
    permitsRequired: null,
    bestMonths: "Oct–Feb",
    avgDailyBudgetInr: 3100,
  },
  {
    id: "ahmedabad",
    aliases: ["ahmedabad", "amd", "adi", "gandhinagar"],
    airport: {
      code: "AMD",
      name: "Sardar Vallabhbhai Patel International Airport",
      city: "Ahmedabad",
    },
    station: {
      code: "ADI",
      name: "Ahmedabad Junction (Kalupur)",
      city: "Ahmedabad",
    },
    lastMileNote:
      "AMD Airport sits ~10 km (25 mins) from ADI Kalupur Junction via BRTS or cabs.",
    permitsRequired: null,
    bestMonths: "Nov–Feb",
    avgDailyBudgetInr: 2800,
  },
  {
    id: "lucknow",
    aliases: ["lucknow", "lko", "ljn"],
    airport: {
      code: "LKO",
      name: "Chaudhary Charan Singh International Airport",
      city: "Lucknow",
    },
    station: {
      code: "LKO",
      name: "Lucknow Charbagh NR",
      city: "Lucknow",
      alternateCodes: ["LJN"],
    },
    lastMileNote:
      "Lucknow Metro Red Line connects Chaudhary Charan Singh Airport (LKO) directly to Charbagh station in ~20 mins.",
    permitsRequired: null,
    bestMonths: "Oct–Mar",
    avgDailyBudgetInr: 2600,
  },
  {
    id: "guwahati",
    aliases: ["guwahati", "gau", "ghy", "kyq"],
    airport: {
      code: "GAU",
      name: "Lokpriya Gopinath Bordoloi International Airport",
      city: "Guwahati",
    },
    station: {
      code: "GHY",
      name: "Guwahati Railway Station",
      city: "Guwahati",
      alternateCodes: ["KYQ"],
    },
    lastMileNote:
      "GAU Airport (~22 km, 45 mins) and GHY/KYQ stations serve as the primary gateway to Assam, Meghalaya, and Arunachal.",
    permitsRequired: null,
    bestMonths: "Oct–Apr",
    avgDailyBudgetInr: 2800,
  },
  {
    id: "chandigarh",
    aliases: ["chandigarh", "ixc", "cdg", "mohali", "panchkula"],
    airport: {
      code: "IXC",
      name: "Shaheed Bhagat Singh International Airport",
      city: "Chandigarh",
    },
    station: {
      code: "CDG",
      name: "Chandigarh Junction",
      city: "Chandigarh",
    },
    lastMileNote:
      "IXC Airport and CDG Junction are 15–25 mins from Sector 17/ISBT-43 for onward Himachal and Ladakh buses/cabs.",
    permitsRequired: null,
    bestMonths: "Oct–Mar",
    avgDailyBudgetInr: 3000,
  },

  // Top Indian tourist destinations
  {
    id: "sikkim",
    aliases: [
      "sikkim",
      "gangtok",
      "pelling",
      "lachung",
      "lachen",
      "north sikkim",
      "namchi",
      "ravangla",
      "tsomgo",
      "nathula",
      "ixb",
      "njp",
      "siliguri",
    ],
    airport: {
      code: "IXB",
      name: "Bagdogra Airport",
      city: "Siliguri",
      alternateCodes: ["PYG"],
    },
    station: {
      code: "NJP",
      name: "New Jalpaiguri Junction",
      city: "Siliguri",
    },
    lastMileNote:
      "From IXB Bagdogra or NJP New Jalpaiguri, take a shared sumo or private cab to Gangtok (~120 km, 4–4.5 hrs along NH10).",
    permitsRequired:
      "No permit for Gangtok/Pelling for Indian citizens; Protected Area Permit (PAP) required for Tsomgo Lake, Nathula Pass, and North Sikkim (Lachen/Lachung). Foreign nationals require RAP.",
    bestMonths: "Mar–Jun, Oct–Dec",
    avgDailyBudgetInr: 3500,
  },
  {
    id: "darjeeling",
    aliases: ["darjeeling", "kalimpong", "kurseong", "mirik", "sandakphu"],
    airport: {
      code: "IXB",
      name: "Bagdogra Airport",
      city: "Siliguri",
    },
    station: {
      code: "NJP",
      name: "New Jalpaiguri Junction",
      city: "Siliguri",
      alternateCodes: ["DJ"],
    },
    lastMileNote:
      "From IXB Bagdogra or NJP New Jalpaiguri, take a shared jeep/cab (~70 km, 2.5–3.5 hrs via Rohini or Kurseong) or the DHR Toy Train from NJP.",
    permitsRequired: null,
    bestMonths: "Mar–May, Oct–Dec",
    avgDailyBudgetInr: 3000,
  },
  {
    id: "meghalaya",
    aliases: [
      "meghalaya",
      "shillong",
      "cherrapunji",
      "cherrapunjee",
      "sohra",
      "dawki",
      "mawlynnong",
      "nongriat",
      "shl",
    ],
    airport: {
      code: "GAU",
      name: "Lokpriya Gopinath Bordoloi International Airport",
      city: "Guwahati",
      alternateCodes: ["SHL"],
    },
    station: {
      code: "GHY",
      name: "Guwahati Railway Station",
      city: "Guwahati",
    },
    lastMileNote:
      "From GAU Guwahati Airport (limited flights also land at SHL Umroi) or GHY station, take a shared cab/taxi to Shillong (~100–120 km, 3–3.5 hrs); Cherrapunji (Sohra) is 55 km further south.",
    permitsRequired: null,
    bestMonths: "Oct–May",
    avgDailyBudgetInr: 3200,
  },
  {
    id: "arunachal",
    aliases: [
      "arunachal",
      "arunachal pradesh",
      "tawang",
      "bomdila",
      "dirang",
      "ziro",
      "itanagar",
      "mechuka",
      "bhalukpong",
      "tez",
      "rny",
    ],
    airport: {
      code: "GAU",
      name: "Lokpriya Gopinath Bordoloi International Airport",
      city: "Guwahati",
      alternateCodes: ["TEZ", "HGI"],
    },
    station: {
      code: "RNY",
      name: "Rangiya Junction",
      city: "Rangiya",
      alternateCodes: ["GHY"],
    },
    lastMileNote:
      "From GAU/GHY or TEZ Tezpur / RNY Rangiya, drive via Bhalukpong–Dirang–Sela Tunnel to Tawang (~450 km from Guwahati, 12–14 hrs usually split with an overnight halt at Dirang/Bomdila).",
    permitsRequired:
      "Inner Line Permit (ILP) mandatory for all Indian visitors (apply online at arunachalilp.com); Protected Area Permit (PAP) mandatory for foreign nationals.",
    bestMonths: "Mar–Jun, Sep–Nov",
    avgDailyBudgetInr: 3800,
  },
  {
    id: "goa",
    aliases: [
      "goa",
      "north goa",
      "south goa",
      "panaji",
      "panjim",
      "calangute",
      "baga",
      "anjuna",
      "palolem",
      "madgaon",
      "margao",
      "goi",
      "gox",
      "mao",
      "thvm",
    ],
    airport: {
      code: "GOI",
      name: "Goa Dabolim International Airport",
      city: "Vasco da Gama",
      alternateCodes: ["GOX"],
    },
    station: {
      code: "MAO",
      name: "Madgaon Junction",
      city: "Margao",
      alternateCodes: ["THVM", "KRMI"],
    },
    lastMileNote:
      "Fly into GOI (Dabolim, central/south Goa) or GOX (Mopa, north Goa); railheads are THVM Thivim for North Goa and MAO Madgaon for South Goa (30–60 mins by pre-paid taxi or GoaMiles).",
    permitsRequired: null,
    bestMonths: "Nov–Feb",
    avgDailyBudgetInr: 4000,
  },
  {
    id: "ladakh",
    aliases: [
      "ladakh",
      "leh",
      "nubra",
      "pangong",
      "tso moriri",
      "hanle",
      "khardung la",
      "zanskar",
      "kargil",
      "ixl",
      "jat",
    ],
    airport: {
      code: "IXL",
      name: "Kushok Bakula Rimpochee Airport",
      city: "Leh",
    },
    station: {
      code: "JAT",
      name: "Jammu Tawi",
      city: "Jammu",
      alternateCodes: ["CDG", "SVDK"],
    },
    lastMileNote:
      "Flying into IXL Leh requires 24–48 hrs acclimatization at 3,500m. By rail + road, travel from JAT Jammu Tawi via Srinagar–Kargil (~700 km, 2 days) or CDG Chandigarh via Manali–Sarchu (Jun–Sep).",
    permitsRequired:
      "Inner Line Permit / Ladakh Environment & Wildlife Fee required for Nubra Valley, Pangong Tso, Tso Moriri, and Hanle (available online at lahdclehpermit.in).",
    bestMonths: "May–Sep",
    avgDailyBudgetInr: 4200,
  },
  {
    id: "spiti",
    aliases: [
      "spiti",
      "spiti valley",
      "kaza",
      "tabo",
      "keylong",
      "chandratal",
      "kalpa",
      "kinnaur",
      "langza",
      "klk",
    ],
    airport: {
      code: "IXC",
      name: "Chandigarh International Airport",
      city: "Chandigarh",
      alternateCodes: ["KUU", "IXL"],
    },
    station: {
      code: "CDG",
      name: "Chandigarh Junction",
      city: "Chandigarh",
      alternateCodes: ["KLK"],
    },
    lastMileNote:
      "From IXC/CDG or KLK Kalka, travel via Shimla–Kinnaur–Tabo–Kaza (all-weather NH5/NH505, ~420 km, 2 days) or the seasonal Manali–Atal Tunnel–Kunzum Pass route (Jun–Oct).",
    permitsRequired:
      "No permit for Indian citizens; Protected Area Permit (PAP) required for foreign nationals entering Spiti via Kinnaur/Sumdo.",
    bestMonths: "May–Oct",
    avgDailyBudgetInr: 3200,
  },
  {
    id: "manali",
    aliases: [
      "manali",
      "kasol",
      "kullu",
      "tosh",
      "parvati valley",
      "sissu",
      "solang",
      "bhuntar",
      "kuu",
    ],
    airport: {
      code: "KUU",
      name: "Kullu–Manali Airport (Bhuntar)",
      city: "Bhuntar",
      alternateCodes: ["IXC"],
    },
    station: {
      code: "CDG",
      name: "Chandigarh Junction",
      city: "Chandigarh",
      alternateCodes: ["KLK"],
    },
    lastMileNote:
      "From KUU Bhuntar, Manali is ~50 km (1.5 hrs) and Kasol is ~30 km (1 hr). From IXC/CDG Chandigarh, overnight Volvo buses or cabs take 7–9 hrs (~290 km).",
    permitsRequired:
      "Rohtang Pass vehicle permit required only if crossing Rohtang top; Atal Tunnel route to Sissu/Keylong needs no Rohtang permit.",
    bestMonths: "Mar–Jun, Oct–Jan",
    avgDailyBudgetInr: 2800,
  },
  {
    id: "rishikesh",
    aliases: [
      "rishikesh",
      "haridwar",
      "dehradun",
      "mussoorie",
      "shivpuri",
      "ded",
      "hw",
      "ynrk",
    ],
    airport: {
      code: "DED",
      name: "Jolly Grant Airport",
      city: "Dehradun",
    },
    station: {
      code: "HW",
      name: "Haridwar Junction",
      city: "Haridwar",
      alternateCodes: ["KGM", "YNRK", "DDN"],
    },
    lastMileNote:
      "From DED Jolly Grant Airport (~20 km, 35 mins) or HW Haridwar Junction (~25 km, 45 mins; YNRK Yog Nagari Rishikesh also has direct trains), cabs and autos reach Tapovan/Laxman Jhula directly.",
    permitsRequired: null,
    bestMonths: "Feb–Jun, Sep–Nov",
    avgDailyBudgetInr: 2600,
  },
  {
    id: "nainital",
    aliases: [
      "nainital",
      "bhimtal",
      "almora",
      "mukteshwar",
      "ranikhet",
      "kathgodam",
      "jim corbett",
      "corbett",
      "kgm",
      "pgv",
      "rishikesh/nainital",
    ],
    airport: {
      code: "DED",
      name: "Dehradun / Pantnagar (PGV) Airport",
      city: "Dehradun",
      alternateCodes: ["PGV"],
    },
    station: {
      code: "KGM",
      name: "Kathgodam Railway Station",
      city: "Kathgodam",
      alternateCodes: ["HW"],
    },
    lastMileNote:
      "From KGM Kathgodam (~35 km, 1–1.5 hrs) or PGV Pantnagar Airport (~65 km, 2 hrs; DED Dehradun ~275 km), shared cabs and buses climb directly to Nainital.",
    permitsRequired: null,
    bestMonths: "Mar–Jun, Sep–Nov",
    avgDailyBudgetInr: 2800,
  },
  {
    id: "kashmir",
    aliases: [
      "kashmir",
      "srinagar",
      "gulmarg",
      "pahalgam",
      "sonamarg",
      "jammu",
      "katra",
      "sxr",
      "svdk",
    ],
    airport: {
      code: "SXR",
      name: "Sheikh ul-Alam International Airport",
      city: "Srinagar",
    },
    station: {
      code: "JAT",
      name: "Jammu Tawi",
      city: "Jammu",
      alternateCodes: ["SVDK"],
    },
    lastMileNote:
      "Fly direct into SXR Srinagar (~12 km, 30 mins to Dal Lake). By rail, alight at JAT Jammu Tawi or SVDK Katra and travel via NH44 (~250 km, 7–8 hrs) or the Banihal–Srinagar rail link.",
    permitsRequired: null,
    bestMonths: "Apr–Oct (Dec–Feb for snow/Gulmarg)",
    avgDailyBudgetInr: 3800,
  },
  {
    id: "kerala",
    aliases: [
      "kerala",
      "munnar",
      "alleppey",
      "alappuzha",
      "kochi",
      "cochin",
      "ernakulam",
      "thekkady",
      "wayanad",
      "varkala",
      "kovalam",
      "trivandrum",
      "thiruvananthapuram",
      "cok",
      "trv",
      "ers",
      "allp",
    ],
    airport: {
      code: "COK",
      name: "Cochin International Airport",
      city: "Kochi",
      alternateCodes: ["TRV"],
    },
    station: {
      code: "ERS",
      name: "Ernakulam Junction",
      city: "Kochi",
      alternateCodes: ["ALLP", "TVC"],
    },
    lastMileNote:
      "From COK Airport or ERS Ernakulam Junction, Munnar is ~115 km (3.5–4 hrs by cab/KSRTC bus) and Alleppey (ALLP station) is ~55–85 km (1.5–2 hrs).",
    permitsRequired: null,
    bestMonths: "Sep–Mar",
    avgDailyBudgetInr: 3500,
  },
  {
    id: "rajasthan",
    aliases: [
      "rajasthan",
      "jaipur",
      "udaipur",
      "jodhpur",
      "jaisalmer",
      "pushkar",
      "mount abu",
      "jai",
      "udr",
      "jp",
      "udz",
    ],
    airport: {
      code: "JAI",
      name: "Jaipur International Airport",
      city: "Jaipur",
      alternateCodes: ["UDR"],
    },
    station: {
      code: "JP",
      name: "Jaipur Junction",
      city: "Jaipur",
      alternateCodes: ["UDZ"],
    },
    lastMileNote:
      "JAI/JP (Jaipur) and UDR/UDZ (Udaipur) sit within 15–30 mins of the city centres; express trains and AC sleeper buses link Jaipur, Udaipur, and Jodhpur.",
    permitsRequired: null,
    bestMonths: "Oct–Mar",
    avgDailyBudgetInr: 3200,
  },
  {
    id: "andaman",
    aliases: [
      "andaman",
      "andamans",
      "andaman and nicobar",
      "port blair",
      "havelock",
      "swaraj dweep",
      "neil island",
      "shaheed dweep",
      "sri vijaya puram",
      "ixz",
    ],
    airport: {
      code: "IXZ",
      name: "Veer Savarkar International Airport",
      city: "Port Blair",
    },
    station: null,
    lastMileNote:
      "Island territory with no mainland rail link: fly into IXZ Port Blair, then take government or private catamarans (Makruzz/Nautika, 1.5–2.5 hrs) to Havelock and Neil Island.",
    permitsRequired:
      "No Restricted Area Permit needed for Indian citizens or most foreign nationals for 30 designated islands; tribal reserve areas remain strictly prohibited.",
    bestMonths: "Nov–Apr",
    avgDailyBudgetInr: 4800,
  },
  {
    id: "coorg",
    aliases: ["coorg", "kodagu", "madikeri", "kushalnagar", "virajpet", "myq", "ixe", "mys"],
    airport: {
      code: "MYQ",
      name: "Mysore Airport",
      city: "Mysuru",
      alternateCodes: ["IXE", "BLR"],
    },
    station: {
      code: "MYS",
      name: "Mysuru Junction",
      city: "Mysuru",
      alternateCodes: ["SBC"],
    },
    lastMileNote:
      "No railhead inside Coorg: arrive at MYS Mysuru (~120 km, 2.5–3 hrs to Madikeri), IXE Mangaluru (~140 km, 3.5 hrs), or BLR Bengaluru (~265 km, 5–6 hrs by KSRTC bus/cab).",
    permitsRequired: null,
    bestMonths: "Oct–May",
    avgDailyBudgetInr: 3400,
  },
  {
    id: "hampi",
    aliases: ["hampi", "hosapete", "hospet", "vdy", "hbx", "hpt"],
    airport: {
      code: "VDY",
      name: "Jindal Vijaynagar Airport",
      city: "Toranagallu",
      alternateCodes: ["HBX", "BLR"],
    },
    station: {
      code: "HPT",
      name: "Hosapete Junction",
      city: "Hosapete",
    },
    lastMileNote:
      "HPT Hosapete Junction is ~13 km (25 mins by auto/bus) from Hampi Bazaar; VDY Jindal Vijaynagar Airport is ~35 km (45 mins) and HBX Hubballi is ~165 km (3 hrs).",
    permitsRequired: null,
    bestMonths: "Oct–Feb",
    avgDailyBudgetInr: 2400,
  },
];

function normalizePlace(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[,()]+/g, " ")
    .replace(/\s+/g, " ");
}

function findHub(raw: string): HubProfile | null {
  const cleaned = normalizePlace(raw);
  if (!cleaned) return null;

  // Exact alias match first
  for (const hub of HUBS) {
    if (hub.aliases.includes(cleaned)) return hub;
  }

  // Substring / token match (prefer longer alias matches to avoid accidental short-code collisions)
  const tokens = cleaned.split(" ");
  let best: { hub: HubProfile; score: number } | null = null;
  for (const hub of HUBS) {
    for (const alias of hub.aliases) {
      if (alias.length <= 3) {
        if (tokens.includes(alias) && (!best || alias.length > best.score)) {
          best = { hub, score: alias.length };
        }
      } else if (
        cleaned.includes(alias) &&
        (!best || alias.length > best.score)
      ) {
        best = { hub, score: alias.length };
      }
    }
  }
  return best?.hub ?? null;
}

function maybeDirectAirport(raw: string, hub: HubProfile | null): AirportHub | null {
  if (!hub?.airport) return null;
  const code = raw.trim().toUpperCase();
  if (
    hub.airport.alternateCodes?.includes(code) &&
    code !== hub.airport.code
  ) {
    return {
      code,
      name: `${code} Airport`,
      city: hub.airport.city,
      alternateCodes: [
        hub.airport.code,
        ...hub.airport.alternateCodes.filter((c) => c !== code),
      ],
    };
  }
  return hub.airport;
}

function maybeDirectStation(raw: string, hub: HubProfile | null): StationHub | null {
  if (!hub?.station) return null;
  const code = raw.trim().toUpperCase();
  if (
    hub.station.alternateCodes?.includes(code) &&
    code !== hub.station.code
  ) {
    return {
      code,
      name: `${code} Railway Station`,
      city: hub.station.city,
      alternateCodes: [
        hub.station.code,
        ...hub.station.alternateCodes.filter((c) => c !== code),
      ],
    };
  }
  return hub.station;
}

function inferStandaloneAirport(raw: string): AirportHub | null {
  const trimmed = raw.trim();
  if (/^[A-Z]{3}$/i.test(trimmed)) {
    const code = trimmed.toUpperCase();
    return { code, name: `${code} Airport`, city: code };
  }
  return null;
}

/**
 * Deterministically resolves Indian origin and destination transit hubs
 * (nearest airports, railheads, last-mile transfer notes, permits, seasons, and budget).
 */
export function resolveTransitHubs(
  origin: string,
  destination: string,
): TransitHubResolution {
  const origHub = findHub(origin);
  const destHub = findHub(destination);

  const originAirport =
    maybeDirectAirport(origin, origHub) ?? inferStandaloneAirport(origin);
  const originStation = maybeDirectStation(origin, origHub);
  const destAirport =
    maybeDirectAirport(destination, destHub) ??
    inferStandaloneAirport(destination);
  const destStation = maybeDirectStation(destination, destHub);

  // Specialize Kerala Alleppey & Rajasthan Udaipur when explicitly requested
  const destClean = normalizePlace(destination);
  let resolvedDestAirport = destAirport;
  let resolvedDestStation = destStation;
  let lastMileNote =
    destHub?.lastMileNote ??
    `Direct hub mapping unavailable for ${destination.trim() || "this destination"}; verify nearest major airport or railway junction before booking.`;

  if (destHub?.id === "kerala" && (destClean.includes("alleppey") || destClean.includes("alappuzha"))) {
    resolvedDestStation = {
      code: "ALLP",
      name: "Alappuzha Railway Station",
      city: "Alleppey",
      alternateCodes: ["ERS", "TVC"],
    };
    lastMileNote =
      "ALLP Alappuzha station connects directly to the backwaters; from COK Cochin Airport (~85 km, 2 hrs) or ERS Ernakulam (~55 km, 1.5 hrs), cabs and KSRTC buses run frequently.";
  } else if (destHub?.id === "kerala" && (destClean.includes("trivandrum") || destClean.includes("thiruvananthapuram") || destClean.includes("kovalam") || destClean.includes("varkala"))) {
    resolvedDestAirport = {
      code: "TRV",
      name: "Thiruvananthapuram International Airport",
      city: "Thiruvananthapuram",
      alternateCodes: ["COK"],
    };
  } else if (destHub?.id === "rajasthan" && (destClean.includes("udaipur") || destClean.includes("mount abu"))) {
    resolvedDestAirport = {
      code: "UDR",
      name: "Maharana Pratap Airport",
      city: "Udaipur",
      alternateCodes: ["JAI"],
    };
    resolvedDestStation = {
      code: "UDZ",
      name: "Udaipur City",
      city: "Udaipur",
      alternateCodes: ["JP"],
    };
  }

  return {
    origin: origin.trim(),
    destination: destination.trim(),
    originAirport,
    originStation,
    destAirport: resolvedDestAirport,
    destStation: resolvedDestStation,
    lastMileNote,
    permitsRequired: destHub?.permitsRequired ?? null,
    bestMonths: destHub?.bestMonths ?? "Year-round (check local season)",
    avgDailyBudgetInr: destHub?.avgDailyBudgetInr ?? 3000,
    knownOrigin: origHub !== null,
    knownDestination: destHub !== null,
  };
}
