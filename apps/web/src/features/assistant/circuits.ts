export type CircuitDayPlan = {
  day: number;
  title: string;
  morning: string;
  afternoon: string;
  evening: string;
  stay: string;
  driveNote?: string;
};

export type RegionalCircuit = {
  region: string;
  baseHub: string;
  keyExcursions: string[];
  suggestedCircuitByDays: CircuitDayPlan[];
  permitLeadTime: string | null;
  logisticsTips: string[];
};

type CircuitTemplate = {
  id: string;
  aliases: readonly string[];
  region: string;
  baseHub: string;
  defaultDays: number;
  keyExcursions: readonly string[];
  permitLeadTime: string | null;
  logisticsTips: readonly string[];
  buildDays: (days: number) => CircuitDayPlan[];
};

function clampDays(days: number | null | undefined, fallback: number): number {
  if (typeof days !== "number" || !Number.isFinite(days) || days < 1) {
    return fallback;
  }
  return Math.min(Math.round(days), 10);
}

function fitToDays(
  coreDays: CircuitDayPlan[],
  requestedDays: number,
  extraDays: CircuitDayPlan[] = [],
): CircuitDayPlan[] {
  if (requestedDays <= coreDays.length) {
    if (requestedDays === 1) return [coreDays[0]];
    if (requestedDays === coreDays.length) return coreDays;
    // Keep arrival day, best middle excursion days, and departure day
    const middleCount = Math.max(requestedDays - 2, 0);
    const selected = [
      coreDays[0],
      ...coreDays.slice(1, 1 + middleCount),
      coreDays[coreDays.length - 1],
    ];
    return selected.map((d, idx) => ({ ...d, day: idx + 1 }));
  }

  const combined = [
    ...coreDays.slice(0, -1),
    ...extraDays.slice(0, requestedDays - coreDays.length),
    coreDays[coreDays.length - 1],
  ];
  return combined.map((d, idx) => ({ ...d, day: idx + 1 }));
}

const CIRCUITS: readonly CircuitTemplate[] = [
  {
    id: "sikkim",
    aliases: [
      "sikkim",
      "gangtok",
      "north sikkim",
      "east sikkim",
      "pelling",
      "lachung",
      "lachen",
      "tsomgo",
      "changu",
      "nathula",
      "zuluk",
      "namchi",
      "ravangla",
    ],
    region: "Sikkim",
    baseHub: "Gangtok",
    defaultDays: 4,
    keyExcursions: [
      "Tsomgo (Changu) Lake",
      "Baba Mandir",
      "Nathula Pass (closed Mon/Tue)",
      "Lachung & Yumthang Valley / Zero Point",
      "Lachen & Gurudongmar Lake",
      "Pelling (Skywalk, Pemayangtse Monastery, Khecheopalri Lake)",
      "Namchi / Ravangla Buddha Park",
      "Zuluk / Old Silk Route",
    ],
    permitLeadTime:
      "Protected Area Permit (PAP) is mandatory for Tsomgo Lake, Baba Mandir, Nathula Pass, and North Sikkim (Lachung/Lachen). Submit ID proof + 2 passport photos to a Sikkim-registered tour operator on Day 1 (at least 1 day prior). Nathula Pass is closed on Mondays and Tuesdays.",
    logisticsTips: [
      "Never stay inside Gangtok for all days — use Gangtok as your Day 1 arrival & permit hub, then branch out to East, North, or West/South Sikkim.",
      "IXB (Bagdogra) / NJP to Gangtok takes ~4–4.5 hrs (120 km along NH10); plan morning arrivals so permit paperwork finishes before evening.",
      "Only Sikkim-registered taxis can enter Nathula and North Sikkim; reserve a shared or private Bolero/Innova via a registered Gangtok operator.",
      "North Sikkim (Lachung/Lachen) requires 6–7 hrs mountain driving each way from Gangtok with a mandatory overnight stay.",
    ],
    buildDays: (days) => {
      if (days >= 6) {
        const sixPlus: CircuitDayPlan[] = [
          {
            day: 1,
            title: "Arrival IXB/NJP → Gangtok & Permit Submission",
            morning:
              "Arrive at Bagdogra (IXB) or NJP station; start shared Sumo/private cab transfer along Teesta river.",
            afternoon:
              "Reach Gangtok (~4–4.5 hrs) and check in near MG Marg.",
            evening:
              "Stroll MG Marg and submit ID + photos via registered operator for East & North Sikkim PAP.",
            stay: "Gangtok",
            driveNote: "120 km · 4–4.5 hrs",
          },
          {
            day: 2,
            title: "East Sikkim: Tsomgo Lake, Baba Mandir & Nathula Pass",
            morning:
              "Early 7:30 AM departure to Tsomgo (Changu) Lake (12,310 ft) and Nathula Pass (14,140 ft — closed Mon/Tue).",
            afternoon:
              "Visit Baba Harbhajan Singh Mandir and high-altitude snow viewpoints (or Kupup if Nathula is closed).",
            evening:
              "Drive back to Gangtok; pack a light overnight bag for North Sikkim.",
            stay: "Gangtok",
            driveNote: "110 km round-trip · 6–7 hrs total",
          },
          {
            day: 3,
            title: "Gangtok → Lachen (North Sikkim)",
            morning:
              "Depart ~9:00 AM after permit clearance, stopping at Seven Sisters & Naga Waterfalls.",
            afternoon:
              "Cross Chungthang confluence and ascend along the Teesta valley to Lachen.",
            evening:
              "Early dinner and rest for pre-dawn high-altitude departure.",
            stay: "Lachen",
            driveNote: "110 km · 6–7 hrs",
          },
          {
            day: 4,
            title: "Gurudongmar Lake → Transfer to Lachung",
            morning:
              "Start ~4:30–5:00 AM for Gurudongmar Lake (17,800 ft) via Thangu Valley.",
            afternoon:
              "Return to Lachen for lunch, then drive via Chungthang to Lachung.",
            evening: "Relax along the Lachung Chu river in crisp mountain air.",
            stay: "Lachung",
            driveNote: "130 km · 6–7 hrs",
          },
          {
            day: 5,
            title: "Yumthang Valley & Zero Point → Return to Gangtok",
            morning:
              "Drive through Shingba Rhododendron Sanctuary to Yumthang Valley and optional Zero Point (15,300 ft).",
            afternoon:
              "Lunch at Lachung and descend 6 hrs back to Gangtok.",
            evening:
              "Unwind at MG Marg and pick up Sikkimese tea/souvenirs.",
            stay: "Gangtok",
            driveNote: "120 km · 6–7 hrs",
          },
          {
            day: 6,
            title: "West Sikkim: Pelling (Skywalk & Pemayangtse) or Departure",
            morning:
              days >= 7
                ? "Drive from Gangtok to Pelling (~5 hrs) via Ravangla Buddha Park."
                : "Morning visit to Rumtek or Enchey Monastery & Tashi Viewpoint.",
            afternoon:
              days >= 7
                ? "Visit Chenrezig Skywalk, Pemayangtse Monastery & Rabdentse Ruins."
                : "Drive down from Gangtok to IXB Bagdogra or NJP station (~4.5 hrs).",
            evening:
              days >= 7
                ? "Sunset views of Kanchenjunga from Upper Pelling."
                : "Board evening return flight or train.",
            stay: days >= 7 ? "Pelling" : "Transit / Home",
            driveNote: days >= 7 ? "130 km · 5 hrs" : "120 km · 4.5 hrs",
          },
        ];
        if (days >= 7) {
          sixPlus.push({
            day: 7,
            title: "Pelling Sightseeing → Return to IXB/NJP",
            morning:
              "Visit Khecheopalri Wishing Lake and Kanchenjunga Waterfalls.",
            afternoon:
              "Drive from Pelling to Bagdogra (IXB) or NJP via Jorethang/Melli (~4.5–5 hrs).",
            evening: "Depart from IXB/NJP.",
            stay: "Transit / Home",
            driveNote: "135 km · 4.5–5 hrs",
          });
        }
        return fitToDays(sixPlus, days);
      }

      if (days === 5) {
        return [
          {
            day: 1,
            title: "Arrival IXB/NJP → Gangtok (4h) & Permit Prep",
            morning:
              "Arrive at IXB Bagdogra or NJP; take shared Sumo or cab up NH10 to Gangtok.",
            afternoon:
              "Check in near MG Marg and grab momos/thukpa after the 4–4.5 hr hill drive.",
            evening:
              "Stroll MG Marg and submit ID + photos via registered operator for Day 2 East Sikkim & Day 3 North Sikkim PAP.",
            stay: "Gangtok",
            driveNote: "120 km · 4–4.5 hrs",
          },
          {
            day: 2,
            title: "East Sikkim: Tsomgo Lake, Baba Mandir & Nathula Pass",
            morning:
              "Depart ~7:30 AM for Tsomgo (Changu) Lake and Nathula Pass (14,140 ft — closed Mon/Tue).",
            afternoon:
              "Visit Baba Mandir and snow ridges; keep warm layers handy.",
            evening:
              "Return to Gangtok and pack a light overnight bag for Lachung.",
            stay: "Gangtok",
            driveNote: "110 km round-trip · 6–7 hrs",
          },
          {
            day: 3,
            title: "Gangtok → Lachung (North Sikkim)",
            morning:
              "Start ~9:00 AM after PAP clearance; stop at Seven Sisters Waterfall & Naga Falls.",
            afternoon:
              "Drive via Chungthang to Lachung valley (~6–7 hrs total).",
            evening: "Acclimatize in Lachung village with hot local dinner.",
            stay: "Lachung",
            driveNote: "115 km · 6–7 hrs",
          },
          {
            day: 4,
            title: "Yumthang Valley & Zero Point → Return to Gangtok",
            morning:
              "Early drive to Yumthang Valley (Valley of Flowers) and Zero Point (Yumesamdong, subject to snow/weather).",
            afternoon:
              "Return to Lachung for lunch, then drive 6 hrs back to Gangtok.",
            evening: "Relaxed evening at MG Marg.",
            stay: "Gangtok",
            driveNote: "140 km · 7 hrs total",
          },
          {
            day: 5,
            title: "Gangtok Monasteries (Rumtek/Enchey) → IXB/NJP",
            morning:
              "Cover Tashi Viewpoint, Enchey Monastery, or Rumtek Monastery before check-out.",
            afternoon: "Drive 4–4.5 hrs down to IXB Bagdogra or NJP.",
            evening: "Board return flight or overnight train.",
            stay: "Transit / Home",
            driveNote: "120 km · 4–4.5 hrs",
          },
        ];
      }

      const fourDay: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Arrival IXB/NJP → Gangtok (4h) & East Sikkim Permits",
          morning:
            "Arrive at Bagdogra (IXB) or NJP; take shared Sumo or cab to Gangtok (~4–4.5 hrs).",
          afternoon: "Check in and rest around MG Marg.",
          evening:
            "Walk MG Marg and submit ID + 2 photos at a registered desk for Day 2 East Sikkim PAP.",
          stay: "Gangtok",
          driveNote: "120 km · 4–4.5 hrs",
        },
        {
          day: 2,
          title: "East Sikkim: Tsomgo Lake, Baba Mandir & Nathula Pass",
          morning:
            "Early 7:30 AM excursion to Tsomgo (Changu) Lake and Nathula Pass (closed Mon/Tue).",
          afternoon:
            "Visit Baba Mandir and high-altitude snow viewpoints (or Zuluk/Kupup ridge if Nathula is closed).",
          evening: "Return to Gangtok for dinner at Lal Bazaar / MG Marg.",
          stay: "Gangtok",
          driveNote: "110 km round-trip · 6–7 hrs",
        },
        {
          day: 3,
          title:
            "South/West Sikkim (Namchi/Ravangla or Pelling) OR Zuluk Old Silk Route",
          morning:
            "Head out of Gangtok to Ravangla Buddha Park & Namchi Char Dham, OR drive to Pelling (Skywalk & Pemayangtse Monastery), OR explore Zuluk on the Old Silk Route.",
          afternoon:
            "Explore Himalayan viewpoints, monasteries, and waterfalls.",
          evening:
            "Sunset over Kanchenjunga; stay in Pelling/Zuluk or return to Gangtok.",
          stay: "Pelling / Namchi / Gangtok",
          driveNote: "75–130 km · 3–5 hrs",
        },
        {
          day: 4,
          title: "Gangtok Local Monasteries → Return to IXB/NJP",
          morning:
            "Visit Rumtek Monastery, Enchey Monastery, and Tashi Viewpoint.",
          afternoon:
            "Drive 4–4.5 hrs back to IXB Bagdogra Airport or NJP station.",
          evening: "Board return flight/train.",
          stay: "Transit / Home",
          driveNote: "120 km · 4–4.5 hrs",
        },
      ];

      return fitToDays(fourDay, days);
    },
  },
  {
    id: "darjeeling",
    aliases: [
      "darjeeling",
      "kalimpong",
      "kurseong",
      "mirik",
      "lamahatta",
      "tinchuley",
      "takdah",
      "sandakphu",
    ],
    region: "Darjeeling & Kalimpong",
    baseHub: "Darjeeling",
    defaultDays: 4,
    keyExcursions: [
      "Tiger Hill Sunrise",
      "Batasia Loop & Ghum Monastery",
      "Mall Road & Happy Valley Tea Estate",
      "Mirik Lake & Pashupati Market",
      "Lamahatta / Tinchuley / Takdah",
      "Kalimpong (Deolo Hill & Durpin Monastery)",
      "Kurseong Tea Estates (Makaibari / Castleton)",
    ],
    permitLeadTime:
      "No permit needed for Indian citizens across Darjeeling, Mirik, Kalimpong, or Kurseong (Singalila/Sandakphu treks require forest entry tickets at Manebhanjan).",
    logisticsTips: [
      "From IXB/NJP, shared jeeps take ~2.5–3.5 hrs via Rohini or Kurseong; book DHR Toy Train joyride tickets on IRCTC well in advance.",
      "Combine Tiger Hill (4:00 AM start) with Batasia Loop and Ghum Monastery on the same morning loop to beat traffic.",
      "Split nights between Darjeeling and Kalimpong or an offbeat homestay in Lamahatta/Tinchuley instead of backtracking daily.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Arrival IXB/NJP → Kurseong Tea Estates → Darjeeling",
          morning:
            "Arrive at IXB/NJP; climb via Kurseong stopping at Makaibari or Castleton Tea Estate.",
          afternoon:
            "Reach Darjeeling (~3 hrs), check in near Chowrasta / Mall Road.",
          evening: "Walk Mall Road, Glenary's & Keventer's.",
          stay: "Darjeeling",
          driveNote: "70 km · 3 hrs",
        },
        {
          day: 2,
          title: "Tiger Hill Sunrise, Batasia Loop, Ghum & Joyride",
          morning:
            "4:00 AM drive to Tiger Hill for Kanchenjunga sunrise, followed by Batasia Loop and Ghum Monastery.",
          afternoon:
            "Ride the UNESCO DHR Toy Train (Ghum–Darjeeling) and visit Himalayan Mountaineering Institute & Happy Valley Tea Estate.",
          evening: "Café hopping around Observatory Hill and Mall Road.",
          stay: "Darjeeling",
        },
        {
          day: 3,
          title: "Mirik Lake OR Lamahatta / Tinchuley / Kalimpong Loop",
          morning:
            "Day excursion to Mirik Lake via Simana Viewpoint (pine forests & tea gardens) OR transfer via Lamahatta & Tinchuley to Kalimpong.",
          afternoon:
            "If in Kalimpong, visit Deolo Hill, Durpin Monastery & Morgan House; if via Mirik, boat at Sumendu Lake.",
          evening: "Enjoy quiet hill sunset and local momos/thukpa.",
          stay: "Kalimpong / Darjeeling",
          driveNote: "50–60 km · 2.5 hrs",
        },
        {
          day: 4,
          title: "Morning Viewpoints → Return to IXB/NJP",
          morning:
            "Short morning stroll at Deolo or Darjeeling Rock Garden / Peace Pagoda.",
          afternoon:
            "Descend via Teesta or Rohini Road to IXB Bagdogra / NJP (~2.5–3 hrs).",
          evening: "Board return flight or train.",
          stay: "Transit / Home",
          driveNote: "70–80 km · 2.5–3 hrs",
        },
      ];
      return fitToDays(core, days);
    },
  },
  {
    id: "meghalaya",
    aliases: [
      "meghalaya",
      "shillong",
      "cherrapunji",
      "cherrapunjee",
      "sohra",
      "nongriat",
      "dawki",
      "shnongpdeng",
      "mawlynnong",
      "krang suri",
      "umiam",
      "laitlum",
    ],
    region: "Meghalaya",
    baseHub: "Shillong",
    defaultDays: 5,
    keyExcursions: [
      "Umiam Lake & Laitlum Canyon (Shillong)",
      "Cherrapunji / Sohra (Nohkalikai Falls, Seven Sisters, Wei Sawdong)",
      "Nongriat Double Decker Living Root Bridge & Rainbow Falls",
      "Mawlynnong (Asia's Cleanest Village)",
      "Dawki & Shnongpdeng (Umngot River boating/camping)",
      "Krang Suri Falls (Jaintia Hills)",
    ],
    permitLeadTime:
      "No ILP/PAP required for Indian citizens in Meghalaya. Carry valid photo ID for hotel/homestay registration (especially near Dawki border).",
    logisticsTips: [
      "NEVER stay in Shillong all days — Meghalaya's highlights are 2–4 hrs apart across Sohra (Cherrapunji), Dawki/Shnongpdeng, and Jaintia Hills.",
      "From GAU Guwahati Airport/GHY, Shillong is 3–3.5 hrs via Umiam Lake; hire a dedicated cab for the full Shillong–Sohra–Dawki–Jaintia loop.",
      "Nongriat Double Decker Root Bridge requires ~3,500 steep steps each way from Tyrna; start by 7:30 AM or stay overnight in a Nongriat homestay.",
      "Umngot River at Dawki/Shnongpdeng is crystal clear mostly from Nov to Mar (can turn muddy during heavy monsoon rains).",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Guwahati → Umiam Lake → Shillong & Laitlum Canyon",
          morning:
            "Arrive at Guwahati (GAU/GHY) and drive to Shillong (~3 hrs), stopping at Umiam Lake viewpoint.",
          afternoon:
            "Visit Laitlum Grand Canyon and Don Bosco Museum or Ward's Lake.",
          evening: "Walk Police Bazar and sample Khasi Jadoh & live music.",
          stay: "Shillong",
          driveNote: "100 km · 3–3.5 hrs",
        },
        {
          day: 2,
          title: "Shillong → Cherrapunji / Sohra Waterfalls & Caves",
          morning:
            "Drive ~2 hrs south to Sohra via Mawkdok Dympep Valley viewpoint.",
          afternoon:
            "Cover Nohkalikai Falls, Seven Sisters Falls, Wei Sawdong (3-tier waterfall), and Mawsmai/Arwah Caves.",
          evening:
            "Relax at your Sohra homestay overlooking the misty canyon.",
          stay: "Cherrapunji (Sohra)",
          driveNote: "55 km · 2 hrs",
        },
        {
          day: 3,
          title: "Nongriat Double Decker Living Root Bridge & Rainbow Falls",
          morning:
            "7:30 AM drive to Tyrna village and descend ~3,500 stone steps to Nongriat Double Decker Living Root Bridge.",
          afternoon:
            "Hike further to Rainbow Falls (optional) and climb back up to Tyrna by late afternoon.",
          evening: "Rest sore legs in Sohra.",
          stay: "Cherrapunji (Sohra)",
          driveNote: "20 km to Tyrna · 5–6 hrs trek",
        },
        {
          day: 4,
          title: "Sohra → Mawlynnong → Dawki / Shnongpdeng (Umngot River)",
          morning:
            "Drive to Mawlynnong (cleanest village) & Riwai Single Root Bridge.",
          afternoon:
            "Continue to Dawki & Shnongpdeng for transparent Umngot River boating, kayaking, or cliff jumping.",
          evening:
            "Riverside camping or homestay in Shnongpdeng / Dawki.",
          stay: "Shnongpdeng / Dawki",
          driveNote: "105 km · 3.5 hrs",
        },
        {
          day: 5,
          title: "Krang Suri Falls (Jaintia Hills) → Guwahati",
          morning:
            "Drive from Shnongpdeng to turquoise Krang Suri Falls (~1.5–2 hrs) for morning swim/photos.",
          afternoon:
            "Drive back via Jowai–Shillong bypass to Guwahati (GAU/GHY, ~4.5–5 hrs).",
          evening: "Board evening flight/train from Guwahati.",
          stay: "Transit / Home",
          driveNote: "180 km · 5–5.5 hrs",
        },
      ];
      return fitToDays(core, days);
    },
  },
  {
    id: "arunachal",
    aliases: [
      "arunachal",
      "arunachal pradesh",
      "tawang",
      "dirang",
      "sela",
      "bum la",
      "madhuri lake",
      "bomdila",
      "bhalukpong",
      "ziro",
      "itanagar",
      "mechuka",
    ],
    region: "Arunachal Pradesh (Tawang Circuit)",
    baseHub: "Tawang",
    defaultDays: 6,
    keyExcursions: [
      "Dirang & Sangti Valley (acclimatization)",
      "Sela Pass (13,700 ft), Sela Tunnel & Sela Lake",
      "Jaswant Garh War Memorial & Nuranang (Jung) Falls",
      "Tawang Monastery & Tawang War Memorial",
      "Bum La Pass & Madhuri Lake (Shonga-tser)",
      "Bomdila Monastery",
    ],
    permitLeadTime:
      "Mandatory Inner Line Permit (ILP) for all Indian visitors — apply online in advance at eilp.arunachal.gov.in (or arunachalilp.com). Bum La Pass & Madhuri Lake require a separate Deputy Commissioner permit + Army clearance arranged 1 day prior in Tawang using a local Tawang SUV.",
    logisticsTips: [
      "Guwahati to Tawang is ~450 km (12–14 hrs); NEVER drive non-stop — break the climb at Dirang (1,500m) for altitude acclimatization.",
      "Outside Assam/Tawang cabs cannot visit Bum La Pass & Madhuri Lake; hire a local Tawang Innova/Sumo at Tawang taxi stand.",
      "Carry warm thermals year-round — Sela Pass and Bum La frequently see sub-zero windchill and sudden snow.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Guwahati / Tezpur → Bhalukpong → Dirang",
          morning:
            "Early pickup from GAU/GHY (or Tezpur) and cross Bhalukpong ILP checkpost.",
          afternoon:
            "Climb through Kameng valley to Dirang (~7–8 hrs from Guwahati, ~4.5 hrs from Tezpur).",
          evening: "Acclimatize at Dirang; visit Dirang Dzong.",
          stay: "Dirang",
          driveNote: "300 km from GAU · 7–8 hrs",
        },
        {
          day: 2,
          title: "Dirang (Sangti Valley) → Sela Pass & Sela Lake → Tawang",
          morning:
            "Quick stop at Sangti Valley, then ascend via Sela Tunnel / Sela Pass (13,700 ft) & frozen Sela Lake.",
          afternoon:
            "Stop at Jaswant Garh War Memorial and Nuranang (Jung) Falls before reaching Tawang.",
          evening:
            "Submit ID/photos to a local Tawang cab driver for Day 4 Bum La permit.",
          stay: "Tawang",
          driveNote: "135 km · 5–6 hrs",
        },
        {
          day: 3,
          title: "Tawang Monastery, Giant Buddha & War Memorial",
          morning:
            "Explore 400-year-old Tawang Monastery (Galden Namgey Lhatse) and Urgelling Monastery.",
          afternoon: "Visit Giant Buddha Statue and craft centre.",
          evening:
            "Attend the moving Light & Sound show at Tawang War Memorial.",
          stay: "Tawang",
        },
        {
          day: 4,
          title: "Bum La Pass & Madhuri Lake (Shonga-tser) Excursion",
          morning:
            "Depart ~7:00 AM in a permitted local Tawang SUV up to Bum La Pass (15,200 ft, Indo-China border).",
          afternoon:
            "Visit Sangetsar / Madhuri Lake and PTSO Lake on the return loop.",
          evening: "Hot thukpa in Tawang market and pack for return descent.",
          stay: "Tawang",
          driveNote: "90 km loop · 6–7 hrs",
        },
        {
          day: 5,
          title: "Tawang → Bomdila",
          morning: "Descend back across Sela corridor toward Bomdila.",
          afternoon:
            "Visit Bomdila Monastery (upper gompa) and Eagle's Nest viewpoint.",
          evening: "Rest in Bomdila to split the return drive.",
          stay: "Bomdila",
          driveNote: "175 km · 6–7 hrs",
        },
        {
          day: 6,
          title: "Bomdila → Tezpur / Guwahati",
          morning: "Early descent via Tenga and Bhalukpong back to the plains.",
          afternoon: "Continue to Guwahati (GAU/GHY) or Tezpur.",
          evening: "Board late evening flight/train (or buffer a night in Guwahati).",
          stay: "Transit / Home",
          driveNote: "260 km to GAU · 6–7 hrs",
        },
      ];
      return fitToDays(core, days);
    },
  },
  {
    id: "ladakh",
    aliases: [
      "ladakh",
      "leh",
      "nubra",
      "hunder",
      "turtuk",
      "pangong",
      "tso moriri",
      "hanle",
      "khardung la",
      "sham valley",
      "zanskar",
      "kargil",
    ],
    region: "Ladakh",
    baseHub: "Leh",
    defaultDays: 5,
    keyExcursions: [
      "Leh Acclimatization (Shanti Stupa & Leh Market)",
      "Sham Valley (Magnetic Hill, Sangam, Alchi, Hall of Fame)",
      "Nubra Valley via Khardung La (Diskit Monastery, Hunder Sand Dunes, Turtuk)",
      "Pangong Tso via Shyok River Route",
      "Chang La Pass, Thiksey & Hemis Monasteries",
      "Hanle Dark Sky Reserve & Tso Moriri",
    ],
    permitLeadTime:
      "Ladakh Inner Line Permit / Environment & Wildlife Fee required for Nubra Valley, Pangong Tso, Tso Moriri, and Hanle (apply online at lahdclehpermit.in or through Leh hotel/agent on Day 1).",
    logisticsTips: [
      "Day 1 in Leh (3,500m) MUST be complete rest & hydration to avoid AMS — never rush straight to Khardung La or Pangong on Day 1/2.",
      "Take the Shyok River road directly from Nubra to Pangong to avoid backtracking through Leh.",
      "Only postpaid SIMs (BSNL, Jio, Airtel) work in Ladakh; prepaid SIMs from outside J&K/Ladakh lose signal.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Fly into Leh (IXL) — Mandatory Acclimatization & Local",
          morning:
            "Land at Leh Airport (3,500m); transfer to hotel and hydrate well with zero strenuous activity.",
          afternoon: "Rest indoors to adjust to altitude.",
          evening:
            "Gentle sunset visit to Shanti Stupa and Leh Main Market; arrange Ladakh ILP online/via hotel.",
          stay: "Leh",
        },
        {
          day: 2,
          title: "Sham Valley Acclimatization Loop",
          morning:
            "Drive west to Hall of Fame, Gurudwara Pathar Sahib, and Magnetic Hill.",
          afternoon:
            "See Indus-Zanskar Sangam at Nimmu and ancient Alchi or Likir Monastery.",
          evening: "Return to Leh for early dinner.",
          stay: "Leh",
          driveNote: "130 km round-trip · 4–5 hrs",
        },
        {
          day: 3,
          title: "Leh → Khardung La → Nubra Valley (Diskit & Hunder)",
          morning:
            "Cross Khardung La (17,582 ft) descending into Nubra Valley along the Shyok river.",
          afternoon:
            "Visit towering Maitreya Buddha at Diskit Monastery and Bactrian camel dunes at Hunder.",
          evening: "Stargazing at Hunder/Diskit camp or homestay.",
          stay: "Nubra Valley (Hunder / Diskit)",
          driveNote: "125 km · 5 hrs",
        },
        {
          day: 4,
          title: "Nubra → Shyok Valley → Pangong Tso",
          morning:
            "Take the scenic Shyok river route directly from Nubra toward Durbuk and Tangtse.",
          afternoon:
            "Arrive at shimmering Pangong Tso (14,270 ft) as lake colors shift from turquoise to cobalt.",
          evening: "Sunset walk along the Spangmik / Merak shoreline.",
          stay: "Pangong Tso (Spangmik / Man / Merak)",
          driveNote: "160 km · 5.5–6 hrs",
        },
        {
          day: 5,
          title: "Pangong Tso → Chang La → Thiksey / Hemis → Leh",
          morning:
            "Catch sunrise over Pangong, then climb Chang La Pass (17,590 ft).",
          afternoon:
            "Stop at Hemis Monastery, Thiksey Monastery, and Rancho's School (Druk Padma Karpo) near Shey.",
          evening: "Final evening in Leh Market.",
          stay: "Leh",
          driveNote: "160 km · 5.5 hrs",
        },
      ];
      const extras: CircuitDayPlan[] = [
        {
          day: 6,
          title: "Turtuk (Balti Village) OR Hanle Dark Sky Reserve",
          morning:
            "Extend Nubra to Turtuk (last village before LoC) OR drive Pangong → Chushul → Hanle.",
          afternoon:
            "Explore Balti apricot orchards in Turtuk or Indian Astronomical Observatory in Hanle.",
          evening: "Overnight under Bortle-1 skies (Hanle) or return toward Tso Moriri / Leh.",
          stay: "Turtuk / Hanle / Tso Moriri",
          driveNote: "170 km · 5–6 hrs",
        },
        {
          day: 7,
          title: "Tso Moriri / Return to Leh → Fly Out",
          morning:
            "Morning drive back to Leh via Puga Valley & Tanglang La (if from Tso Moriri) or morning flight from IXL.",
          afternoon: "Airport drop at Kushok Bakula Rimpochee Airport (IXL).",
          evening: "Depart Leh.",
          stay: "Transit / Home",
        },
      ];
      return fitToDays(core, days, extras);
    },
  },
  {
    id: "spiti",
    aliases: [
      "spiti",
      "spiti valley",
      "kaza",
      "tabo",
      "chandratal",
      "kalpa",
      "kinnaur",
      "chitkul",
      "sangla",
      "nako",
      "langza",
      "kibber",
      "hikkim",
      "komic",
    ],
    region: "Spiti Valley",
    baseHub: "Kaza",
    defaultDays: 6,
    keyExcursions: [
      "Shimla–Narkanda–Sangla/Chitkul (Kinnaur)",
      "Kalpa (Kinnaur Kailash views)",
      "Nako Lake & 1000-year-old Tabo Monastery",
      "Kaza, Key Monastery & Kibber / Chicham Bridge",
      "High Villages: Hikkim (highest post office), Komic & Langza",
      "Pin Valley (Mudh) & Dhankar Monastery",
      "Chandratal Lake & Kunzum Pass → Atal Tunnel → Manali",
    ],
    permitLeadTime:
      "No permit required for Indian citizens for the Shimla–Kinnaur–Kaza–Manali Spiti circuit; foreign nationals require a Protected Area Permit (PAP) via Reckong Peo/Shimla for the Kinnaur–Sumdo corridor.",
    logisticsTips: [
      "ALWAYS start from Shimla–Kinnaur–Kaza (gradual altitude gain) and exit via Kunzum Pass–Chandratal–Atal Tunnel–Manali (Jun–Oct) rather than rushing straight up from Manali.",
      "Kunzum Pass & Chandratal Lake are open only ~Jun to mid-Oct; in winter/spring (Nov–May), enter and exit via the all-weather Shimla–Kinnaur route.",
      "Cash is king in Spiti (ATMs in Kaza frequently run dry); carry enough INR cash from Shimla/Reckong Peo.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Chandigarh / Shimla → Narkanda → Sangla / Chitkul",
          morning:
            "Start early from Shimla/Chandigarh climbing through Narkanda apple belt.",
          afternoon:
            "Enter Kinnaur along the Sutlej and Baspa rivers to Sangla / Chitkul (last inhabited village on Indo-Tibetan border).",
          evening: "Walk along the Baspa river; rest at moderate altitude.",
          stay: "Chitkul / Sangla",
          driveNote: "235 km from Shimla · 8 hrs",
        },
        {
          day: 2,
          title: "Sangla / Chitkul → Kalpa",
          morning: "Morning stroll in Chitkul village before heading to Reckong Peo.",
          afternoon:
            "Climb to Kalpa; explore Roghi Suicide Point and wooden temples.",
          evening: "Golden sunset over the Kinnaur Kailash massif.",
          stay: "Kalpa",
          driveNote: "65 km · 3 hrs",
        },
        {
          day: 3,
          title: "Kalpa → Nako Lake → Gue → Tabo",
          morning:
            "Drive past Khab confluence and Ka loops to Nako Lake (12,000 ft).",
          afternoon:
            "Cross Sumdo into Spiti Valley, detouring to Gue Mummy Monastery before reaching Tabo.",
          evening: "Explore the 1,000-year-old mud-brick Tabo Monastery.",
          stay: "Tabo",
          driveNote: "160 km · 6 hrs",
        },
        {
          day: 4,
          title: "Tabo → Dhankar Monastery → Pin Valley → Kaza",
          morning:
            "Visit cliff-perched Dhankar Monastery & optional hike to Dhankar Lake.",
          afternoon:
            "Detour into Pin Valley (Mudh village) before checking into Kaza.",
          evening: "Walk Kaza market & try sea-buckthorn tea.",
          stay: "Kaza",
          driveNote: "85 km · 4 hrs",
        },
        {
          day: 5,
          title: "Kaza High Villages: Key, Kibber, Chicham, Hikkim, Komic, Langza",
          morning:
            "Visit iconic Key Monastery, Kibber village, and Asia's highest suspension bridge at Chicham.",
          afternoon:
            "Drive to Hikkim (send a postcard from world's highest post office), Komic (highest motorable village), and Langza Buddha statue.",
          evening: "Return to Kaza for dinner.",
          stay: "Kaza",
          driveNote: "100 km loop · 6 hrs",
        },
        {
          day: 6,
          title: "Kaza → Kunzum Pass → Chandratal Lake → Manali (via Atal Tunnel)",
          morning:
            "Cross Losar and Kunzum Pass (14,931 ft) to Chandratal Lake (Jun–Oct; otherwise return via Tabo/Kalpa).",
          afternoon:
            "Drive through Batal–Chhatru and exit via Atal Tunnel into Manali.",
          evening: "Board overnight Volvo from Manali or rest in Old Manali.",
          stay: "Manali / Overnight Bus",
          driveNote: "195 km · 7–8 hrs",
        },
      ];
      return fitToDays(core, days);
    },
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
      "vagator",
      "ashwem",
      "morjim",
      "palolem",
      "agonda",
      "cabo de rama",
      "cola beach",
      "dudhsagar",
      "old goa",
      "madgaon",
      "margao",
    ],
    region: "Goa",
    baseHub: "Panaji / North & South Goa",
    defaultDays: 4,
    keyExcursions: [
      "North Goa Beaches (Vagator, Anjuna, Ashwem, Morjim)",
      "Fort Aguada & Chapora Fort",
      "Panjim Fontainhas Latin Quarter & Old Goa Churches",
      "South Goa Serenity (Palolem, Agonda, Cabo de Rama, Cola Beach)",
      "Dudhsagar Falls & Spice Plantation (Monsoon/Winter)",
    ],
    permitLeadTime:
      "No travel permit required. Dudhsagar Falls jeep safari slots are regulated by Goa Forest Department at Mollem/Collem and typically open Oct–May.",
    logisticsTips: [
      "Split stays between North Goa (2 nights) and South Goa (2 nights) — driving end-to-end across Goa takes 2–2.5 hrs each way.",
      "Fly into GOX (Mopa) for North Goa or GOI (Dabolim) for Central/South Goa; railheads are THVM (North) and MAO (South).",
      "Skip the noisy Baga–Calangute stretch if you prefer cleaner cafés and sunset cliffs — choose Ashwem, Morjim, Vagator (North) and Agonda, Palolem (South).",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Arrival → North Goa Forts & Sunset Beaches (Vagator / Ashwem)",
          morning:
            "Land at GOX/GOI or arrive at THVM/MAO; pick up rental scooter/cab and check in around Assagao/Vagator/Ashwem.",
          afternoon: "Explore Fort Aguada or Reis Magos Fort.",
          evening:
            "Sunset from Chapora Fort or Vagator cliffs followed by Assagao café dinner.",
          stay: "North Goa (Assagao / Vagator / Ashwem)",
        },
        {
          day: 2,
          title: "North Goa: Morjim–Ashwem Coast, Anjuna & Fontainhas",
          morning:
            "Slow morning beach walk & swim at Ashwem or Morjim beach.",
          afternoon:
            "Walk colourful Fontainhas Latin Quarter in Panaji and visit Basilica of Bom Jesus in Old Goa.",
          evening:
            "Sunset sundowner at Anjuna/Vagator shack or Mandovi riverfront.",
          stay: "North Goa",
        },
        {
          day: 3,
          title: "Transfer to South Goa: Cabo de Rama, Cola & Agonda",
          morning:
            "Check out and drive south (~2 hrs); optional morning detour to Dudhsagar Falls / Sahakari Spice Farm.",
          afternoon:
            "Visit Cabo de Rama Fort and kayak the hidden lagoon at Cola Beach.",
          evening: "Quiet sunset and seafood dinner on Agonda Beach.",
          stay: "South Goa (Agonda / Palolem)",
          driveNote: "80 km · 2–2.5 hrs",
        },
        {
          day: 4,
          title: "Palolem Kayaking & Departure",
          morning:
            "Morning kayak or paddleboard in calm Palolem Bay (or Butterfly Beach boat).",
          afternoon: "Head to GOI Dabolim / MAO Madgaon (~1–1.5 hrs).",
          evening: "Depart Goa.",
          stay: "Transit / Home",
        },
      ];
      return fitToDays(core, days);
    },
  },
  {
    id: "kerala",
    aliases: [
      "kerala",
      "kochi",
      "cochin",
      "fort kochi",
      "munnar",
      "kolukkumalai",
      "thekkady",
      "periyar",
      "alleppey",
      "alappuzha",
      "kumarakom",
      "varkala",
      "kovalam",
      "trivandrum",
      "wayanad",
    ],
    region: "Kerala",
    baseHub: "Kochi (Gateway)",
    defaultDays: 5,
    keyExcursions: [
      "Fort Kochi (Chinese Fishing Nets, Mattancherry, Jew Town)",
      "Munnar (Tea Estates, Eravikulam National Park, Kolukkumalai Sunrise)",
      "Thekkady (Periyar Wildlife Sanctuary & Spice Plantations)",
      "Alleppey / Kumarakom Backwaters (Shikara / Houseboat)",
      "Varkala Cliff Beaches & Jatayu Earth's Center",
    ],
    permitLeadTime:
      "No state permit required. Book Eravikulam National Park (Munnar) and Periyar Boat Safari (Thekkady) tickets online in advance during Oct–Mar.",
    logisticsTips: [
      "Do a linear circuit (fly into COK Kochi, fly out of TRV Trivandrum if ending at Varkala) to save a 4.5-hr backtrack.",
      "For Kolukkumalai (world's highest tea estate sunrise), hire a local 4x4 jeep from Suryanelli at 4:30 AM.",
      "A 2–3 hr morning shikara/canoe ride in Alleppey narrow canals often beats staying on a stationary overnight houseboat for value and scenery.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Kochi (Fort Kochi) → Drive to Munnar Hills",
          morning:
            "Arrive at COK/ERS; quick heritage walk at Fort Kochi Chinese Fishing Nets & Jew Town.",
          afternoon:
            "Drive up to Munnar (~115 km, 3.5–4 hrs) past Cheeyappara & Valara Waterfalls.",
          evening: "Check into tea-estate stay and catch evening mist.",
          stay: "Munnar",
          driveNote: "115 km · 3.5–4 hrs",
        },
        {
          day: 2,
          title: "Munnar: Kolukkumalai Sunrise, Eravikulam & Tea Gardens",
          morning:
            "4:30 AM 4x4 jeep safari to Kolukkumalai Tea Estate for sunrise above the clouds (or Eravikulam National Park).",
          afternoon:
            "Visit Mattupetty Dam, Echo Point, and Tata/Lockhart Tea Museum.",
          evening: "Try Kalaripayattu or Kathakali performance in Munnar.",
          stay: "Munnar",
        },
        {
          day: 3,
          title: "Munnar → Thekkady (Periyar) Spice Trails",
          morning:
            "Scenic 3-hr drive through cardamom hills to Thekkady.",
          afternoon:
            "Periyar Lake boat safari (spot wild elephants/gaur) and guided spice plantation walk.",
          evening: "Browse Kumily spice market.",
          stay: "Thekkady",
          driveNote: "90 km · 3 hrs",
        },
        {
          day: 4,
          title: "Thekkady → Alleppey / Kumarakom Backwaters",
          morning:
            "Descend from the Western Ghats to Alleppey or Kumarakom (~3.5–4 hrs).",
          afternoon:
            "Board a backwater houseboat or sunset shikara cruise through palm-lined Vembanad canals.",
          evening: "Enjoy fresh Kerala sadya / karimeen pollichathu by the water.",
          stay: "Alleppey / Kumarakom",
          driveNote: "135 km · 3.5–4 hrs",
        },
        {
          day: 5,
          title: "Alleppey → Varkala Cliff Beaches → TRV/COK",
          morning:
            "Early canoe tour in narrow Alleppey canals, then drive to Varkala (~2.5–3 hrs) or back to COK (~2 hrs).",
          afternoon:
            "Walk Varkala North Cliff overlooking the Arabian Sea; swim at Black Beach / Edava.",
          evening: "Sunset from Varkala Cliff (or depart TRV/COK).",
          stay: "Varkala / Transit",
          driveNote: "115 km · 2.5–3 hrs",
        },
      ];
      return fitToDays(core, days);
    },
  },
  {
    id: "kashmir",
    aliases: [
      "kashmir",
      "srinagar",
      "gulmarg",
      "pahalgam",
      "sonamarg",
      "dal lake",
      "betaab",
      "aru valley",
    ],
    region: "Kashmir",
    baseHub: "Srinagar",
    defaultDays: 5,
    keyExcursions: [
      "Srinagar (Dal Lake Shikara, Mughal Gardens, Old City)",
      "Gulmarg (Gondola Phase 1 & 2 to Apharwat Peak)",
      "Pahalgam (Betaab Valley, Aru Valley, Chandanwari, Baisaran)",
      "Sonamarg (Thajiwas Glacier & Sindh Valley)",
    ],
    permitLeadTime:
      "No state permit needed for Indian citizens. Book Gulmarg Gondola Phase 1 & 2 tickets online weeks in advance at jammukashmircablecar.com as daily slots sell out fast.",
    logisticsTips: [
      "Prepaid SIM cards from outside J&K/Ladakh do NOT work in Kashmir — carry a postpaid Jio/Airtel/BSNL connection.",
      "Outside cabs are not allowed inside Pahalgam's Betaab/Aru valleys or Sonamarg's Thajiwas trail; local union cabs/ponies are hired on-site.",
      "Do Gulmarg and Pahalgam as proper day/overnight loops from Srinagar — avoid trying to club two valleys in one day.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Arrive Srinagar (SXR) → Mughal Gardens & Dal Lake Shikara",
          morning:
            "Fly into SXR Srinagar (~30 mins to Dal Lake); check into hotel or houseboat.",
          afternoon:
            "Visit Nishat Bagh, Shalimar Bagh & Pari Mahal overlooking Dal Lake.",
          evening: "Golden hour Shikara ride across Dal Lake & floating market.",
          stay: "Srinagar",
        },
        {
          day: 2,
          title: "Gulmarg Day Trip (Gondola Phase 1 & 2)",
          morning:
            "Drive 1.5–2 hrs from Srinagar to Gulmarg (2,650m).",
          afternoon:
            "Ride Gulmarg Gondola Phase 1 (Kongdoori) and Phase 2 (Apharwat Peak, 3,980m) for snow & panoramic views.",
          evening: "Return to Srinagar for Kashmiri Wazwan dinner.",
          stay: "Srinagar",
          driveNote: "50 km each way · 2 hrs",
        },
        {
          day: 3,
          title: "Srinagar → Pahalgam (Betaab & Aru Valley)",
          morning:
            "Drive ~2.5 hrs via Pampore saffron fields and Awantipora ruins to Pahalgam.",
          afternoon:
            "Hire a local Pahalgam union cab for Aru Valley, Betaab Valley, and Chandanwari.",
          evening: "Walk along the Lidder River.",
          stay: "Pahalgam",
          driveNote: "90 km · 2.5 hrs",
        },
        {
          day: 4,
          title: "Pahalgam (Baisaran) → Return to Srinagar",
          morning:
            "Morning pony/trek up to Baisaran meadow ('Mini Switzerland') or relax by Lidder River.",
          afternoon: "Drive back to Srinagar (~2.5 hrs).",
          evening:
            "Explore Hazratbal Shrine & Lal Chowk / Polo View market for pashmina and dry fruits.",
          stay: "Srinagar",
          driveNote: "90 km · 2.5 hrs",
        },
        {
          day: 5,
          title: "Sonamarg (Thajiwas Glacier) → Departure / Buffer",
          morning:
            "Early drive to Sonamarg (~2.5 hrs) through scenic Sindh Valley; visit Thajiwas Glacier.",
          afternoon: "Return to Srinagar (~2.5 hrs) for late flight, or depart next morning.",
          evening: "Fly out of SXR (or rest in Srinagar if morning flight Day 6).",
          stay: "Srinagar / Transit",
          driveNote: "80 km each way · 2.5 hrs",
        },
      ];
      return fitToDays(core, days);
    },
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
      "neil",
      "neil island",
      "shaheed dweep",
      "radhanagar",
      "sri vijaya puram",
    ],
    region: "Andaman Islands",
    baseHub: "Port Blair",
    defaultDays: 5,
    keyExcursions: [
      "Port Blair (Cellular Jail Light & Sound, Ross Island / Netaji Subhash Chandra Bose Dweep)",
      "Havelock / Swaraj Dweep (Radhanagar Beach, Elephant Beach scuba/snorkeling, Kalapathar Beach)",
      "Neil / Shaheed Dweep (Laxmanpur Sunset, Bharatpur Beach, Natural Bridge)",
    ],
    permitLeadTime:
      "No Restricted Area Permit needed for Indian citizens for Port Blair, Havelock, and Neil Island. Pre-book private ferries (Makruzz / Nautika / Green Ocean) 2–3 weeks prior in peak season (Nov–Mar).",
    logisticsTips: [
      "NEVER stay all days in Port Blair — take morning ferries to Havelock (2–3 nights) and Neil Island (1 night).",
      "Always return to Port Blair at least the evening before your return flight; morning ferries can be delayed by rough seas.",
      "Sunrise is around 5:15–5:30 AM and sunset ~5:15 PM in the Andamans — start sightseeing early.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Arrive Port Blair (IXZ) → Cellular Jail & Corbyn's Cove",
          morning: "Land at Veer Savarkar Airport (IXZ) and check in.",
          afternoon: "Relax at Corbyn's Cove Beach or Anthropological Museum.",
          evening: "Attend Cellular Jail Sound & Light Show.",
          stay: "Port Blair",
        },
        {
          day: 2,
          title: "Ferry to Havelock (Swaraj Dweep) → Radhanagar Beach",
          morning:
            "Morning catamaran (Makruzz/Nautika, ~1.5 hrs) from Haddo Jetty to Havelock Island.",
          afternoon: "Check into resort near Vijaynagar/Govind Nagar.",
          evening:
            "Swim and watch sunset at Asia-acclaimed Radhanagar Beach (Beach No. 7).",
          stay: "Havelock (Swaraj Dweep)",
          driveNote: "Ferry · 1.5–2 hrs",
        },
        {
          day: 3,
          title: "Havelock: Kalapathar Sunrise & Elephant Beach Water Sports",
          morning:
            "Early sunrise at Kalapathar Beach, followed by scuba diving at Nemo Reef or speedboat to Elephant Beach for snorkeling.",
          afternoon: "Relax at beachfront cafés in Havelock.",
          evening: "Stargazing along quiet Vijaynagar shoreline.",
          stay: "Havelock (Swaraj Dweep)",
        },
        {
          day: 4,
          title: "Ferry to Neil Island (Shaheed Dweep) → Natural Bridge & Laxmanpur",
          morning:
            "Morning ferry (~1 hr) from Havelock to laid-back Neil Island.",
          afternoon:
            "Walk to Natural Bridge (Howrah Bridge) at low tide and snorkel at Bharatpur Beach.",
          evening: "Catch wide-horizon sunset at Laxmanpur Beach.",
          stay: "Neil Island (Shaheed Dweep)",
          driveNote: "Ferry · 1 hr",
        },
        {
          day: 5,
          title: "Ferry back to Port Blair → Ross Island / Departure",
          morning:
            "Take morning ferry back to Port Blair (~1.5 hrs); optional boat to Ross Island (Netaji Subhash Chandra Bose Dweep) if flight is late.",
          afternoon: "Transfer to IXZ Airport for afternoon/evening flight.",
          evening: "Fly home.",
          stay: "Transit / Home",
          driveNote: "Ferry · 1.5 hrs",
        },
      ];
      return fitToDays(core, days);
    },
  },
  {
    id: "himachal",
    aliases: [
      "himachal",
      "manali",
      "old manali",
      "solang",
      "atal tunnel",
      "sissu",
      "keylong",
      "kasol",
      "tosh",
      "kheerganga",
      "parvati valley",
      "jibhi",
      "tirthan",
      "bir",
      "bir billing",
      "kullu",
    ],
    region: "Himachal (Manali / Parvati / Tirthan / Bir)",
    baseHub: "Manali / Kasol",
    defaultDays: 4,
    keyExcursions: [
      "Old Manali, Hadimba Temple & Vashisht Hot Springs",
      "Solang Valley & Atal Tunnel → Sissu / Keylong (Lahaul)",
      "Kasol, Chalal & Tosh / Kheerganga (Parvati Valley)",
      "Jibhi & Tirthan Valley (Jalori Pass & Serolsar Lake)",
      "Bir Billing (Paragliding & Tibetan Monasteries)",
    ],
    permitLeadTime:
      "No permit needed for Atal Tunnel → Sissu/Keylong, Kasol, Jibhi, or Bir Billing. Only crossing Rohtang Pass top requires an online NGT/Rohtang vehicle permit (closed Tuesdays).",
    logisticsTips: [
      "From Delhi/Chandigarh, take an overnight Volvo to Aut (for Jibhi/Tirthan), Bhuntar (for Kasol/Tosh), or Manali — don't waste daytime hours on NH3.",
      "Pair Manali with Atal Tunnel → Sissu (Lahaul) + either Kasol/Tosh or Jibhi/Tirthan rather than staying strictly inside Mall Road.",
      "For Bir Billing paragliding, schedule flights in morning/afternoon thermals and keep a 1-day weather buffer.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Arrival → Old Manali, Hadimba & Café Trail",
          morning:
            "Arrive in Manali via overnight Volvo from Delhi/Chandigarh (or KUU Bhuntar flight); check in at Old Manali.",
          afternoon:
            "Visit cedar-forested Hadimba Devi Temple, Vashisht hot springs, and Jogini Waterfall trail.",
          evening: "Riverside dinner and live acoustic cafés in Old Manali.",
          stay: "Old Manali",
        },
        {
          day: 2,
          title: "Solang Valley → Atal Tunnel → Sissu / Keylong (Lahaul)",
          morning:
            "Drive via Solang Valley (paragliding/ropeway) and cross the 9-km Atal Tunnel into dramatic Lahaul Valley.",
          afternoon:
            "Visit Sissu Waterfall, Sissu Lake, and optionally drive up toward Keylong / Koksar.",
          evening: "Return through Atal Tunnel to Manali.",
          stay: "Old Manali",
          driveNote: "95 km round-trip · 5 hrs",
        },
        {
          day: 3,
          title: "Manali → Kullu → Kasol & Tosh (Parvati Valley)",
          morning:
            "Drive ~2.5–3 hrs along Beas & Parvati rivers via Kullu/Bhuntar to Kasol (optional river rafting at Kullu).",
          afternoon:
            "Walk Chalal pine trail or continue up to Barshaini and trek/taxi to Tosh village.",
          evening: "Mountain café sunset in Tosh or riverside dinner in Kasol.",
          stay: "Tosh / Kasol",
          driveNote: "95 km · 3–3.5 hrs",
        },
        {
          day: 4,
          title: "Parvati Valley / Manikaran (or Jibhi / Bir Detour) → Departure",
          morning:
            "Visit Manikaran Sahib hot springs & Gurudwara (or if extending: Jibhi/Tirthan via Aut or Bir Billing paragliding).",
          afternoon:
            "Explore local markets and board evening Volvo from Bhuntar/Kasol back to Delhi/Chandigarh.",
          evening: "Overnight return journey.",
          stay: "Transit / Home",
        },
      ];
      const extras: CircuitDayPlan[] = [
        {
          day: 5,
          title: "Jibhi & Tirthan Valley (Jalori Pass & Serolsar Lake)",
          morning:
            "Drive from Aut/Bhuntar into Banjar/Jibhi; ascend to Jalori Pass (10,800 ft).",
          afternoon:
            "Hike 5 km through oak forests to Serolsar Lake or visit 360° Raghupur Fort.",
          evening: "Trout dinner beside the crystal Tirthan River.",
          stay: "Jibhi / Tirthan Valley",
          driveNote: "75 km from Bhuntar · 2.5 hrs",
        },
        {
          day: 6,
          title: "Bir Billing Paragliding → Overnight Return",
          morning:
            "Drive from Mandi/Jibhi to Bir (~3.5 hrs) for afternoon tandem paragliding from Billing (2,400m) landing at Bir.",
          afternoon:
            "Visit Chokling Monastery & Bir Tibetan Colony sunset cafés.",
          evening: "Board overnight Volvo from Bir back to Delhi/Chandigarh.",
          stay: "Transit / Home",
        },
      ];
      return fitToDays(core, days, extras);
    },
  },
  {
    id: "uttarakhand_kumaon",
    aliases: [
      "nainital",
      "bhimtal",
      "mukteshwar",
      "kainchi dham",
      "jim corbett",
      "corbett",
      "almora",
      "ranikhet",
      "kathgodam",
      "kumaon",
    ],
    region: "Uttarakhand (Kumaon Circuit)",
    baseHub: "Nainital / Bhimtal",
    defaultDays: 4,
    keyExcursions: [
      "Nainital (Naini Lake, Snow View, Naina Devi Temple)",
      "Bhimtal, Naukuchiatal & Sattal Lake Loop",
      "Kainchi Dham (Neem Karoli Baba Ashram)",
      "Mukteshwar (Chauli Ki Jali & Himalayan Orchards)",
      "Jim Corbett National Park (Dhikala / Bijrani Safari)",
    ],
    permitLeadTime:
      "No state permit needed. Jim Corbett National Park safari zones (Bijrani, Jhirna, Dhikala) require advance online booking at corbettonline.uk.gov.in (30–45 days prior for Dhikala).",
    logisticsTips: [
      "Arrive via KGM Kathgodam (Shatabdi/Sampark Kranti from Delhi) — Nainital is just 1 hr uphill, avoiding 7-hr highway drives.",
      "Base in quieter Bhimtal or Mukteshwar if Nainital Mall Road traffic is heavy during weekends/summer.",
      "Visit Kainchi Dham early (6:30–8:00 AM) to beat heavy weekend highway queues.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Kathgodam (KGM) → Bhimtal / Nainital Lakes",
          morning:
            "Arrive at Kathgodam station (or drive from Delhi); climb 1–1.5 hrs into the lake district.",
          afternoon:
            "Boating at Naini Lake, Snow Viewpoint cable car, and Naina Devi Temple.",
          evening: "Evening stroll along Thandi Sadak and Mall Road.",
          stay: "Nainital / Bhimtal",
          driveNote: "35 km · 1–1.5 hrs",
        },
        {
          day: 2,
          title: "Kainchi Dham → Mukteshwar (Orchards & Chauli Ki Jali)",
          morning:
            "Early darshan at Kainchi Dham Ashram, then drive via Bhowali to Mukteshwar.",
          afternoon:
            "Explore Mukteshwar Dham Temple and dramatic cliffs of Chauli Ki Jali.",
          evening: "Stargazing and sunset views of Nanda Devi & Trishul peaks.",
          stay: "Mukteshwar",
          driveNote: "55 km · 2 hrs",
        },
        {
          day: 3,
          title: "Mukteshwar → Sattal / Naukuchiatal → Jim Corbett",
          morning:
            "Stop by serene Sattal or Naukuchiatal lakes for kayaking/ziplining.",
          afternoon:
            "Drive down to Ramnagar / Jim Corbett buffer zone (~3 hrs).",
          evening: "Kosi riverside stay and early sleep for dawn safari.",
          stay: "Jim Corbett (Ramnagar)",
          driveNote: "110 km · 3.5 hrs",
        },
        {
          day: 4,
          title: "Morning Corbett Jeep Safari → Return",
          morning:
            "6:00 AM open-gypsy jungle safari in Bijrani / Jhirna / Garjiya zone.",
          afternoon:
            "Return to resort for brunch, then drive back to Delhi (~5.5 hrs) or Kathgodam/Ramnagar station.",
          evening: "Reach home.",
          stay: "Transit / Home",
        },
      ];
      return fitToDays(core, days);
    },
  },
  {
    id: "uttarakhand_garhwal",
    aliases: [
      "uttarakhand",
      "rishikesh",
      "haridwar",
      "mussoorie",
      "landour",
      "dehradun",
      "shivpuri",
      "auli",
      "joshimath",
      "garhwal",
    ],
    region: "Uttarakhand (Rishikesh / Mussoorie–Landour / Auli)",
    baseHub: "Rishikesh / Mussoorie",
    defaultDays: 4,
    keyExcursions: [
      "Rishikesh (Shivpuri River Rafting, Beatles Ashram, Triveni Ghat Ganga Aarti)",
      "Mussoorie & Landour (Char Dukan, Lal Tibba, George Everest)",
      "Haridwar (Har Ki Pauri)",
      "Auli Ski Slopes & Gorson Bugyal (for 5+ day snow/mountain circuit)",
    ],
    permitLeadTime:
      "No permit required for Rishikesh, Mussoorie, Landour, or Auli.",
    logisticsTips: [
      "Fly into DED Dehradun (20 km from Rishikesh, 60 km from Mussoorie) or take trains to HW Haridwar / YNRK Rishikesh.",
      "Stay in peaceful Landour or Tapovan rather than crowded central Mussoorie Mall Road.",
      "Auli sits ~260 km (8–9 hrs) up the Alaknanda valley from Rishikesh — only add Auli on 5+ day trips.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Arrival → Rishikesh (Beatles Ashram & Ganga Aarti)",
          morning:
            "Arrive at DED Airport / HW Haridwar / YNRK Rishikesh; check in around Tapovan or Laxman Jhula.",
          afternoon:
            "Explore Beatles Ashram (Chaurasi Kutia) and riverside cafés overlooking the Ganga.",
          evening:
            "Attend evening Ganga Aarti at Parmarth Niketan or Triveni Ghat.",
          stay: "Rishikesh (Tapovan)",
        },
        {
          day: 2,
          title: "Shivpuri Rafting → Drive to Mussoorie / Landour",
          morning:
            "16 km white-water rafting from Shivpuri to Nim Beach + cliff jumping.",
          afternoon:
            "Drive via Dehradun up to Mussoorie & Landour (~2.5–3 hrs).",
          evening: "Sunset walk along Camel's Back Road or Mall Road.",
          stay: "Mussoorie / Landour",
          driveNote: "78 km · 2.5–3 hrs",
        },
        {
          day: 3,
          title: "Landour Heritage Trail & George Everest Peak",
          morning:
            "Morning walk through Landour's deodar pines: Char Dukan pancakes, Sisters Bazaar, and Lal Tibba.",
          afternoon:
            "Hike to George Everest House & Cloud's End for Doon valley panoramas.",
          evening: "Quiet café dinner in Landour.",
          stay: "Mussoorie / Landour",
        },
        {
          day: 4,
          title: "Kempty / Dalai Hills → Return via Dehradun / Haridwar",
          morning:
            "Visit Dalai Hills / Company Garden (or early trek to Bhadraj).",
          afternoon:
            "Descend to DED Dehradun Airport or HW Haridwar for return flight/train.",
          evening: "Depart Uttarakhand.",
          stay: "Transit / Home",
          driveNote: "60 km · 2 hrs",
        },
      ];
      const auliExtras: CircuitDayPlan[] = [
        {
          day: 5,
          title: "Rishikesh → Joshimath / Auli (Garhwal High Himalayas)",
          morning:
            "Drive up the Devprayag–Rudraprayag Alaknanda gorge to Joshimath/Auli (~8–9 hrs).",
          afternoon: "Check in with Nanda Devi peak views.",
          evening: "Rest at high altitude (2,800m).",
          stay: "Auli / Joshimath",
          driveNote: "260 km · 8–9 hrs",
        },
        {
          day: 6,
          title: "Auli Artificial Lake & Gorson Bugyal Meadow",
          morning:
            "Take Auli chairlift/ropeway to Auli Lake and trek 3 km across Gorson Bugyal alpine meadows.",
          afternoon: "Enjoy snow activities (Dec–Mar) or panoramic ridge walks.",
          evening: "Overnight at Auli/Joshimath (or begin descent to Srinagar Garhwal).",
          stay: "Auli / Srinagar Garhwal",
        },
      ];
      return fitToDays(core, days, auliExtras);
    },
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
      "bikaner",
    ],
    region: "Rajasthan Heritage Circuit",
    baseHub: "Jaipur / Udaipur",
    defaultDays: 5,
    keyExcursions: [
      "Jaipur (Amber Fort, Hawa Mahal, City Palace, Nahargarh Sunset)",
      "Pushkar / Ajmer en route (Brahma Temple & Pushkar Lake)",
      "Jodhpur (Mehrangarh Fort, Jaswant Thada, Blue City Lanes)",
      "Jaisalmer (Sonar Quila Living Fort, Patwon Ki Haveli, Sam/Khuri Sand Dunes)",
      "Udaipur (City Palace, Lake Pichola Boat, Monsoon Palace, Kumbhalgarh)",
    ],
    permitLeadTime:
      "No permit required for Indian citizens across Rajasthan heritage cities.",
    logisticsTips: [
      "Rajasthan cities are 4–6 hrs apart: pick either the Desert Triangle (Jaipur → Jodhpur → Jaisalmer) OR the Royal Lakes circuit (Jaipur → Pushkar/Jodhpur → Udaipur) for 4–6 day trips.",
      "Take overnight trains between Jaipur, Jodhpur, Jaisalmer, and Udaipur to save daytime sightseeing hours.",
      "Book Khuri or off-beat Sam desert camps in Jaisalmer with proper cultural programs rather than roadside touts.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Jaipur: Amber Fort, Hawa Mahal & Nahargarh Sunset",
          morning:
            "Arrive in Jaipur (JAI/JP); start early at Amber Fort and Panna Meena Ka Kund.",
          afternoon:
            "Visit Jal Mahal viewpoint, Hawa Mahal, Jantar Mantar & City Palace.",
          evening: "Golden sunset over the Pink City from Nahargarh Fort.",
          stay: "Jaipur",
        },
        {
          day: 2,
          title: "Jaipur → Pushkar → Jodhpur (Blue City)",
          morning:
            "Drive or take morning express train west, optionally stopping at Pushkar Lake (~2.5 hrs from Jaipur).",
          afternoon: "Continue to Jodhpur (~3.5 hrs from Pushkar).",
          evening:
            "Walk Clock Tower (Ghanta Ghar) bazaar and Old Blue City lanes.",
          stay: "Jodhpur",
          driveNote: "335 km total · 5.5–6 hrs",
        },
        {
          day: 3,
          title: "Jodhpur (Mehrangarh Fort) → Jaisalmer (or Udaipur)",
          morning:
            "Explore towering Mehrangarh Fort, Jaswant Thada & Toorji Ka Jhalra stepwell.",
          afternoon:
            "Drive or train to Jaisalmer (~4.5–5 hrs) for desert circuit, OR head south via Ranakpur Jain Temples to Udaipur (~4.5 hrs).",
          evening: "Evening views of lit-up Sonar Quila (or Lake Pichola).",
          stay: "Jaisalmer / Udaipur",
          driveNote: "280 km · 4.5–5 hrs",
        },
        {
          day: 4,
          title: "Jaisalmer Sonar Quila & Sam/Khuri Dunes (OR Udaipur Lakes)",
          morning:
            "Walk Jaisalmer Living Fort (Sonar Quila) & Patwon Ki Haveli (OR Udaipur City Palace & Jagdish Temple).",
          afternoon:
            "Head to Sam or Khuri Sand Dunes for camel/jeep dune bashing (OR Sajjangarh Monsoon Palace in Udaipur).",
          evening:
            "Thar Desert sunset, folk music & stargazing (OR Lake Pichola sunset boat ride).",
          stay: "Jaisalmer Desert Camp / Udaipur",
        },
        {
          day: 5,
          title: "Gadisar Lake / Kuldhara (OR Bagore Ki Haveli) → Departure",
          morning:
            "Sunrise at Gadisar Lake & Kuldhara abandoned village (or Fateh Sagar & Saheliyon Ki Bari in Udaipur).",
          afternoon:
            "Catch afternoon/evening flight from JSA/UDR/JDH or overnight train back.",
          evening: "Depart Rajasthan.",
          stay: "Transit / Home",
        },
      ];
      return fitToDays(core, days);
    },
  },
  {
    id: "coorg",
    aliases: ["coorg", "kodagu", "madikeri", "kushalnagar", "virajpet"],
    region: "Coorg (Kodagu)",
    baseHub: "Madikeri",
    defaultDays: 3,
    keyExcursions: [
      "Abbey Falls & Raja's Seat (Madikeri)",
      "Dubare Elephant Camp & Namdroling Golden Temple (Kushalnagar)",
      "Talacauvery, Bhagamandala & Mandalpatti Jeep Ridge",
      "Coffee Plantation Stay & Chiklihole Reservoir",
    ],
    permitLeadTime:
      "No permit required. Book KSRTC/private stay early during long weekends from Bengaluru.",
    logisticsTips: [
      "From Bengaluru (~265 km, 5–6 hrs) or Mysuru (~120 km, 2.5–3 hrs), stop at Kushalnagar Golden Temple & Dubare on the way in so you don't backtrack.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "Bengaluru / Mysuru → Kushalnagar → Madikeri",
          morning:
            "Drive in via Kushalnagar: visit Namdroling Monastery (Golden Temple) & Dubare Elephant Camp.",
          afternoon: "Check into a coffee estate homestay near Madikeri.",
          evening: "Sunset valley views at Raja's Seat & local Pandi curry.",
          stay: "Madikeri (Coorg)",
          driveNote: "265 km from BLR · 5–6 hrs",
        },
        {
          day: 2,
          title: "Mandalpatti 4x4 Ridge, Abbey Falls & Talacauvery",
          morning:
            "Early 4x4 jeep ride to misty Mandalpatti peak and Abbey Falls.",
          afternoon:
            "Drive to Talacauvery (origin of River Cauvery) & Bhagamandala temple.",
          evening: "Guided estate coffee-tasting walk.",
          stay: "Madikeri (Coorg)",
        },
        {
          day: 3,
          title: "Iruppu Falls / Coffee Shopping → Return",
          morning:
            "Visit Omkareshwara Temple & pick up fresh estate coffee/spices (or detour via Iruppu Falls / Nagarhole).",
          afternoon: "Drive back to Mysuru / Bengaluru.",
          evening: "Depart.",
          stay: "Transit / Home",
        },
      ];
      return fitToDays(core, days);
    },
  },
  {
    id: "hampi",
    aliases: ["hampi", "hosapete", "hospet", "kishkinda", "anegundi"],
    region: "Hampi",
    baseHub: "Hampi / Hosapete",
    defaultDays: 3,
    keyExcursions: [
      "Sacred Centre (Virupaksha Temple, Hemakuta Hill, Monolithic Bull)",
      "Royal Enclosure (Vittala Temple Stone Chariot, Lotus Mahal, Elephant Stables)",
      "Hippie Island / Anegundi & Anjanadri Hill Sunset",
      "Tungabhadra Coracle Ride & Sanapur Lake",
    ],
    permitLeadTime:
      "No permit required. Buy ASI composite monuments ticket online for Vittala Temple & Royal Enclosure.",
    logisticsTips: [
      "Overnight train from Bengaluru/Hyderabad to HPT Hosapete (25 mins from Hampi) is the easiest access.",
      "Split into South Bank (UNESCO ruins) and North Bank (Anegundi / Anjanadri / Sanapur) using rented scooters or autos.",
    ],
    buildDays: (days) => {
      const core: CircuitDayPlan[] = [
        {
          day: 1,
          title: "HPT Arrival → Virupaksha, Hemakuta & Matanga Sunset",
          morning:
            "Arrive at Hosapete (HPT) / VDY; check in around Hampi Bazaar or Kamalapur.",
          afternoon:
            "Explore Virupaksha Temple, Kadalekalu Ganesha, and Hemakuta Hill temples.",
          evening: "Climb Matanga Hill for panoramic boulder-ruin sunset.",
          stay: "Hampi",
        },
        {
          day: 2,
          title: "Vittala Temple (Stone Chariot) & Royal Enclosure",
          morning:
            "Early visit to Vittala Temple (Stone Chariot & Musical Pillars) via Tungabhadra river trail.",
          afternoon:
            "Cover Lotus Mahal, Elephant Stables, Queen's Bath, and Pushkarini stepwell.",
          evening: "Coracle ride on Tungabhadra River & sunset at Malyavanta Hill.",
          stay: "Hampi",
        },
        {
          day: 3,
          title: "Anegundi / Sanapur Lake & Anjanadri Hill → Departure",
          morning:
            "Cross to North Bank (Anegundi) for Sanapur Lake boulders & Anjanadri Hill (575 steps).",
          afternoon: "Return to Hosapete (HPT) / VDY airport.",
          evening: "Board overnight train or flight home.",
          stay: "Transit / Home",
        },
      ];
      return fitToDays(core, days);
    },
  },
];

function normalize(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Resolves a realistic multi-day Indian regional circuit for the given
 * destination and duration so itineraries span the hub + real excursions
 * instead of repeating a single base city.
 */
export function getRegionalCircuit(
  destination?: string | null,
  days?: number | null,
): RegionalCircuit | null {
  if (!destination) return null;
  const q = normalize(destination);
  if (!q) return null;

  let matched: CircuitTemplate | undefined;
  let bestLen = 0;

  for (const template of CIRCUITS) {
    for (const alias of template.aliases) {
      if (
        q === alias ||
        new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(q)
      ) {
        if (alias.length > bestLen) {
          matched = template;
          bestLen = alias.length;
        }
      }
    }
  }

  if (!matched) return null;

  const targetDays = clampDays(days, matched.defaultDays);
  return {
    region: matched.region,
    baseHub: matched.baseHub,
    keyExcursions: [...matched.keyExcursions],
    suggestedCircuitByDays: matched.buildDays(targetDays),
    permitLeadTime: matched.permitLeadTime,
    logisticsTips: [...matched.logisticsTips],
  };
}
