import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearFlightCache,
  clearTrainCache,
  compare,
  resolveTransitHubs,
  searchFlights,
  searchTrains,
  validLink,
} from "./index";
import { offer } from "./contracts";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;

beforeEach(() => {
  clearFlightCache();
  clearTrainCache();
  delete process.env.AMADEUS_CLIENT_ID;
  delete process.env.AMADEUS_CLIENT_SECRET;
  delete process.env.AMADEUS_BASE_URL;
  delete process.env.RAPIDAPI_KEY;
  delete process.env.SKYSCANNER_RAPIDAPI_HOST;
  delete process.env.IRCTC_RAPIDAPI_HOST;
  delete process.env.TRAVEL_PROVIDERS;
});

afterEach(() => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("resolveTransitHubs", () => {
  it("resolves Delhi to Sikkim hubs, permits, seasons, and budget", () => {
    const res = resolveTransitHubs("Delhi", "Sikkim");
    expect(res.originAirport?.code).toBe("DEL");
    expect(res.originStation?.code).toBe("NDLS");
    expect(res.destAirport?.code).toBe("IXB");
    expect(res.destStation?.code).toBe("NJP");
    expect(res.lastMileNote).toMatch(/Gangtok/i);
    expect(res.permitsRequired).toMatch(/PAP|Permit/i);
    expect(res.bestMonths).toContain("Mar");
    expect(res.avgDailyBudgetInr).toBeGreaterThan(0);
    expect(res.knownOrigin).toBe(true);
    expect(res.knownDestination).toBe(true);
  });

  it("resolves Mumbai to Meghalaya (Shillong/Cherrapunji)", () => {
    const res = resolveTransitHubs("Mumbai", "Cherrapunji");
    expect(res.originAirport?.code).toBe("BOM");
    expect(res.originStation?.code).toBe("CSMT");
    expect(res.destAirport?.code).toBe("GAU");
    expect(res.destAirport?.alternateCodes).toContain("SHL");
    expect(res.destStation?.code).toBe("GHY");
    expect(res.permitsRequired).toBeNull();
  });

  it("resolves Bengaluru to Goa with alternate hubs", () => {
    const res = resolveTransitHubs("Bengaluru", "Goa");
    expect(res.originAirport?.code).toBe("BLR");
    expect(res.originStation?.code).toBe("SBC");
    expect(res.destAirport?.code).toBe("GOI");
    expect(res.destAirport?.alternateCodes).toContain("GOX");
    expect(res.destStation?.code).toBe("MAO");
    expect(res.destStation?.alternateCodes).toContain("THVM");
  });

  it("resolves key mountain, island, and heritage destinations accurately", () => {
    const arunachal = resolveTransitHubs("Kolkata", "Tawang");
    expect(arunachal.originAirport?.code).toBe("CCU");
    expect(arunachal.originStation?.code).toBe("HWH");
    expect(arunachal.destAirport?.code).toBe("GAU");
    expect(arunachal.destAirport?.alternateCodes).toContain("TEZ");
    expect(arunachal.destStation?.code).toBe("RNY");
    expect(arunachal.permitsRequired).toMatch(/ILP/i);

    const andaman = resolveTransitHubs("Chennai", "Port Blair");
    expect(andaman.originAirport?.code).toBe("MAA");
    expect(andaman.destAirport?.code).toBe("IXZ");
    expect(andaman.destStation).toBeNull();

    const ladakh = resolveTransitHubs("Hyderabad", "Leh");
    expect(ladakh.originAirport?.code).toBe("HYD");
    expect(ladakh.originStation?.code).toBe("SC");
    expect(ladakh.destAirport?.code).toBe("IXL");
    expect(ladakh.destStation?.code).toBe("JAT");

    const hampi = resolveTransitHubs("Pune", "Hampi");
    expect(hampi.originAirport?.code).toBe("PNQ");
    expect(hampi.originStation?.code).toBe("PUNE");
    expect(hampi.destAirport?.code).toBe("VDY");
    expect(hampi.destStation?.code).toBe("HPT");

    const coorg = resolveTransitHubs("Ahmedabad", "Coorg");
    expect(coorg.originAirport?.code).toBe("AMD");
    expect(coorg.destAirport?.code).toBe("MYQ");
    expect(coorg.destStation?.code).toBe("MYS");

    const rishikesh = resolveTransitHubs("Lucknow", "Rishikesh");
    expect(rishikesh.originAirport?.code).toBe("LKO");
    expect(rishikesh.destAirport?.code).toBe("DED");
    expect(rishikesh.destStation?.code).toBe("HW");

    const nainital = resolveTransitHubs("Chandigarh", "Nainital");
    expect(nainital.originAirport?.code).toBe("IXC");
    expect(nainital.originStation?.code).toBe("CDG");
    expect(nainital.destAirport?.code).toBe("DED");
    expect(nainital.destStation?.code).toBe("KGM");
  });

  it("handles unknown places gracefully without crashing", () => {
    const res = resolveTransitHubs("UnknownTown", "MysteryVillage");
    expect(res.knownOrigin).toBe(false);
    expect(res.knownDestination).toBe(false);
    expect(res.originAirport).toBeNull();
    expect(res.destStation).toBeNull();
    expect(res.lastMileNote).toMatch(/MysteryVillage/);
  });
});

describe("searchFlights", () => {
  const sampleTrip = {
    origin: "Delhi",
    destination: "Gangtok",
    start: "2026-12-27",
    end: "2027-01-02",
    people: 2,
    rooms: 1,
    currency: "INR" as const,
  };

  it("returns verified Skyscanner, Google Flights, and MakeMyTrip deep links without fake prices when no keys exist", async () => {
    const res = await searchFlights(sampleTrip);
    expect(res.offers).toEqual([]);
    expect(res.providersUnavailable).toBe(0);
    expect(res.mode).toBe("fallback");
    expect(res.link).toBe(
      "https://www.skyscanner.co.in/transport/flights/del/ixb/261227/?adults=2",
    );
    expect(res.deepLinks?.map((d) => d.provider)).toEqual([
      "Skyscanner",
      "Google Flights",
      "MakeMyTrip",
    ]);
    expect(res.guidance).toContain("DEL → IXB");
    expect(res.guidance).toMatch(/Gangtok/i);
  });

  it("normalizes live Amadeus v2 flight offers and serves 5-minute in-memory cache", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T10:00:00.000Z"));
    process.env.AMADEUS_CLIENT_ID = "test-id";
    process.env.AMADEUS_CLIENT_SECRET = "test-secret";

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/v1/security/oauth2/token")) {
        return new Response(
          JSON.stringify({ access_token: "tok_123", expires_in: 1800 }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          dictionaries: { carriers: { "6E": "IndiGo" } },
          data: [
            {
              id: "1",
              itineraries: [
                {
                  duration: "PT2H15M",
                  segments: [
                    {
                      carrierCode: "6E",
                      number: "2041",
                      departure: { iataCode: "DEL", at: "2026-12-27T07:30:00" },
                      arrival: { iataCode: "IXB", at: "2026-12-27T09:45:00" },
                    },
                  ],
                },
              ],
              price: { grandTotal: "11200.00", currency: "INR" },
              travelerPricings: [
                { price: { total: "5600.00", currency: "INR" } },
              ],
            },
          ],
        }),
        { status: 200 },
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const first = await searchFlights(sampleTrip);
    expect(first.mode).toBe("live");
    expect(first.providersUnavailable).toBe(0);
    expect(first.offers).toHaveLength(1);
    expect(offer.safeParse(first.offers[0]).success).toBe(true);
    expect(first.offers[0]).toMatchObject({
      provider: "Amadeus",
      amountMinor: 560000,
      currency: "INR",
      scope: "person",
      durationMinutes: 135,
      availability: "available",
      sourceType: "live",
    });
    expect(first.offers[0].title).toContain("IndiGo 6E2041 (DEL → IXB)");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Cache hit within 5 min
    vi.advanceTimersByTime(2 * 60 * 1000);
    const second = await searchFlights(sampleTrip);
    expect(second.mode).toBe("cached");
    expect(second.offers[0].sourceType).toBe("cached");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Cache expires after 5 min
    vi.advanceTimersByTime(4 * 60 * 1000);
    const third = await searchFlights(sampleTrip);
    expect(third.mode).toBe("live");
    expect(fetchMock).toHaveBeenCalledTimes(3); // token cached, offers refreshed
  });

  it("supports Skyscanner RapidAPI and filters untrusted links", async () => {
    process.env.RAPIDAPI_KEY = "rapid-key";
    process.env.SKYSCANNER_RAPIDAPI_HOST = "skyscanner80.p.rapidapi.com";

    globalThis.fetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: {
            itineraries: [
              {
                id: "sky-1",
                price: { raw: 6499, currency: "INR" },
                deepLink: "https://evil.example/hijack",
                legs: [
                  {
                    durationInMinutes: 145,
                    stopCount: 0,
                    carriers: {
                      marketing: [{ name: "Air India", alternateId: "AI" }],
                    },
                    segments: [
                      {
                        flightNumber: "879",
                        marketingCarrier: { alternateId: "AI" },
                      },
                    ],
                  },
                ],
              },
            ],
          },
        }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    const res = await searchFlights(sampleTrip);
    expect(res.mode).toBe("live");
    expect(res.offers).toHaveLength(1);
    expect(res.offers[0].provider).toBe("Skyscanner");
    expect(res.offers[0].amountMinor).toBe(649900);
    expect(res.offers[0].url).toBe(res.link); // untrusted deepLink rejected
  });

  it("never crashes when live flight provider fails or returns invalid data", async () => {
    process.env.AMADEUS_CLIENT_ID = "bad-id";
    process.env.AMADEUS_CLIENT_SECRET = "bad-secret";
    globalThis.fetch = vi.fn(async () => {
      throw new Error("Network failure");
    }) as unknown as typeof fetch;

    const res = await searchFlights(sampleTrip);
    expect(res.offers).toEqual([]);
    expect(res.providersUnavailable).toBe(1);
    expect(res.mode).toBe("fallback");
    expect(res.deepLinks?.length).toBe(3);
  });
});

describe("searchTrains", () => {
  const trainTrip = {
    origin: "Delhi",
    destination: "Sikkim",
    start: "2026-12-27",
    end: "2027-01-02",
    people: 2,
    rooms: 1,
    currency: "INR" as const,
  };

  it("returns verified IRCTC & ConfirmTkt links and hub transfer note without fake availability when unconfigured", async () => {
    const res = await searchTrains(trainTrip);
    expect(res.offers).toEqual([]);
    expect(res.providersUnavailable).toBe(0);
    expect(res.mode).toBe("fallback");
    expect(res.link).toBe(
      "https://www.confirmtkt.com/rbooking-d/trains/from-NDLS-to-NJP/27-12-2026",
    );
    expect(res.deepLinks?.map((d) => d.provider)).toEqual([
      "ConfirmTkt",
      "IRCTC",
    ]);
    expect(res.guidance).toContain("NDLS");
    expect(res.guidance).toContain("NJP");
  });

  it("handles destinations with no railhead (Andaman) gracefully", async () => {
    const res = await searchTrains({
      ...trainTrip,
      origin: "Chennai",
      destination: "Port Blair",
    });
    expect(res.offers).toEqual([]);
    expect(res.guidance).toMatch(/No direct railhead/i);
    expect(res.link).toBe("https://www.irctc.co.in/nget/train-search");
  });

  it("normalizes IRCTC RapidAPI responses, caches for 5 minutes, and survives errors", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T10:00:00.000Z"));
    process.env.RAPIDAPI_KEY = "rapid-key";
    process.env.IRCTC_RAPIDAPI_HOST = "irctc1.p.rapidapi.com";

    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: [
            {
              train_number: "20502",
              train_name: "DBRG RAJDHANI",
              from_std: "11:25",
              to_sta: "07:05",
              duration: "19:40",
              availability: [
                { classType: "3A", fare: 2850, status: "AVL 14" },
                { classType: "2A", fare: 3980, status: "RAC 3" },
                { classType: "1A", fare: 4900, status: "REGRET" },
              ],
            },
          ],
        }),
        { status: 200 },
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const first = await searchTrains(trainTrip);
    expect(first.mode).toBe("live");
    expect(first.offers).toHaveLength(2); // 1A REGRET filtered out
    expect(first.offers[0]).toMatchObject({
      provider: "IRCTC",
      amountMinor: 285000,
      currency: "INR",
      durationMinutes: 1180,
      availability: "available",
      sourceType: "live",
    });
    expect(first.offers[0].title).toContain("20502 DBRG RAJDHANI · 3A");

    // Cache hit
    const second = await searchTrains(trainTrip);
    expect(second.mode).toBe("cached");
    expect(second.offers[0].sourceType).toBe("cached");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Error recovery after cache cleared
    clearTrainCache();
    globalThis.fetch = vi.fn(
      async () => new Response("Upstream error", { status: 503 }),
    ) as unknown as typeof fetch;
    const failed = await searchTrains(trainTrip);
    expect(failed.offers).toEqual([]);
    expect(failed.providersUnavailable).toBe(1);
    expect(failed.mode).toBe("fallback");
  });
});

describe("compare & validLink", () => {
  it("integrates hub resolution and deep links into compare()", async () => {
    const flights = await compare("flights", {
      origin: "Mumbai",
      destination: "Meghalaya",
      start: "2026-12-27",
      end: "2027-01-01",
      people: 2,
    });
    expect(flights.hubs?.originAirport?.code).toBe("BOM");
    expect(flights.hubs?.destAirport?.code).toBe("GAU");
    expect(flights.link).toContain("/bom/gau/261227/");
    expect(flights.offers).toEqual([]);

    const trains = await compare("trains", {
      origin: "Bengaluru",
      destination: "Goa",
      start: "2026-12-27",
      end: "2027-01-01",
      people: 2,
    });
    expect(trains.hubs?.originStation?.code).toBe("SBC");
    expect(trains.hubs?.destStation?.code).toBe("MAO");
    expect(trains.link).toContain("from-SBC-to-MAO");
  });

  it("enforces same-night hotel check and strict validLink rules", async () => {
    await expect(
      compare("hotels", {
        origin: "Delhi",
        destination: "Goa",
        start: "2026-12-27",
        end: "2026-12-27",
        people: 2,
      }),
    ).rejects.toThrow("Choose at least one night.");

    expect(validLink("https://www.skyscanner.co.in/flights", ["www.skyscanner.co.in"])).toBe(true);
    expect(validLink("https://user:pass@www.skyscanner.co.in/", ["www.skyscanner.co.in"])).toBe(false);
    expect(validLink("http://www.skyscanner.co.in/", ["www.skyscanner.co.in"])).toBe(false);
    expect(validLink("not a url", ["www.skyscanner.co.in"])).toBe(false);
  });
});
