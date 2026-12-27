import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildOfflineAnswer,
  chat,
  chatCardsSchema,
  extractTripIntent,
  getRegionalCircuit,
  orchestrateTripContext,
  parseChatCards,
  selectLlmEndpoints,
  streamChat,
} from "./index";

const {
  mockAdmin,
  mockFindDestinationNotes,
  mockSearch,
  mockSearchPackages,
  mockWeather,
} = vi.hoisted(() => ({
  mockAdmin: vi.fn(),
  mockFindDestinationNotes: vi.fn(),
  mockSearch: vi.fn(),
  mockSearchPackages: vi.fn(),
  mockWeather: vi.fn(),
}));

vi.mock("@/shared/admin", async () => {
  const actual =
    await vi.importActual<typeof import("@/shared/admin")>("@/shared/admin");
  return {
    ...actual,
    admin: mockAdmin,
  };
});

vi.mock("../knowledge", () => ({
  findDestinationNotes: mockFindDestinationNotes,
}));

vi.mock("../search", () => ({
  search: mockSearch,
}));

vi.mock("../agents", () => ({
  searchPackages: mockSearchPackages,
}));

vi.mock("../travel", async () => {
  const actual =
    await vi.importActual<typeof import("../travel")>("../travel");
  return {
    ...actual,
    weather: mockWeather,
  };
});

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;

const CONV_ID = "11111111-1111-4111-8111-111111111101";
const USER_ID = "22222222-2222-4222-8222-222222222201";
const MSG_ID = "33333333-3333-4333-8333-333333333301";
const PKG_ID = "44444444-4444-4444-8444-444444444401";

function sampleNote() {
  return {
    id: "note-sikkim-pap",
    title: "Sikkim Protected Area Permit Rules",
    excerpt:
      "Indian citizens require a Protected Area Permit (PAP) for Tsomgo Lake, Nathula Pass, and North Sikkim.",
    url: "https://sikkimtourism.gov.in/permits",
    publisher: "Sikkim Tourism",
    kind: "official" as const,
    published_on: "2026-01-10",
    checked_on: "2026-11-01",
    place: "Sikkim",
    related_place: "Gangtok",
    relation: "has_stop" as const,
    category: "permits" as const,
  };
}

function sampleStory() {
  return {
    id: "55555555-5555-4555-8555-555555555501",
    title: "Shared cab from NJP to Gangtok cost ₹350 per seat last winter",
    description:
      "Took an early train to NJP and shared a Sumo up to Gangtok. Historical fare was around ₹350 per person.",
  };
}

function samplePackage() {
  return {
    id: PKG_ID,
    agentId: "66666666-6666-4666-8666-666666666601",
    title: "Sikkim Express Gangtok & Tsomgo",
    slug: "sikkim-express-gangtok-tsomgo",
    destination: "Sikkim",
    states: ["Sikkim"],
    durationDays: 4,
    durationNights: 3,
    priceInrMinor: 1650000,
    priceInr: 16500,
    priceScope: "person" as const,
    minPax: 2,
    maxPax: 10,
    inclusions: ["Hotels", "PAP permit"],
    exclusions: ["Flights"],
    highlights: ["MG Marg", "Tsomgo Lake", "Rumtek Monastery"],
    itinerarySummary: [],
    bestMonths: [3, 4, 5, 10, 11, 12],
    customizable: true,
    active: true,
    createdAt: "2026-11-01T00:00:00Z",
    agent: {
      id: "66666666-6666-4666-8666-666666666601",
      ownerUserId: USER_ID,
      name: "Himalayan Canopy Expeditions",
      slug: "himalayan-canopy",
      city: "Gangtok",
      statesCovered: ["Sikkim"],
      verified: true,
      whatsapp: null,
      email: null,
      website: null,
      bio: "",
      ratingAvg: 4.8,
      active: true,
      createdAt: "2026-11-01T00:00:00Z",
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_MODEL;
  delete process.env.AI_FALLBACK_ENABLED;
  delete process.env.AI_FALLBACK_BASE_URL;
  delete process.env.AI_FALLBACK_MODEL;
  delete process.env.AI_FALLBACK_API_KEY;
  delete process.env.OLLAMA_BASE_URL;
  delete process.env.OLLAMA_MODEL;
  delete process.env.AMADEUS_CLIENT_ID;
  delete process.env.AMADEUS_CLIENT_SECRET;
  delete process.env.RAPIDAPI_KEY;
  delete process.env.SKYSCANNER_RAPIDAPI_HOST;
  delete process.env.IRCTC_RAPIDAPI_HOST;

  mockFindDestinationNotes.mockResolvedValue([sampleNote()]);
  mockSearch.mockResolvedValue({
    items: [sampleStory()],
    nextCursor: null,
    searchMode: "keyword",
  });
  mockSearchPackages.mockResolvedValue([samplePackage()]);
  mockWeather.mockResolvedValue({
    match: { name: "Gangtok", latitude: 27.33, longitude: 88.61 },
    forecast: {
      time: ["2026-12-28", "2026-12-29"],
      temperature_2m_max: [12, 13],
      temperature_2m_min: [4, 5],
      precipitation_probability_max: [10, 20],
    },
    units: {},
    source: "https://open-meteo.com/",
  });
});

afterEach(() => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("extractTripIntent", () => {
  it("extracts Hinglish slots accurately for Delhi se Sikkim query", () => {
    const intent = extractTripIntent(
      "Delhi se Sikkim jana hai 4 din ke liye 20k budget",
    );
    expect(intent.origin).toBe("Delhi");
    expect(intent.destination).toBe("Sikkim");
    expect(intent.days).toBe(4);
    expect(intent.budgetInr).toBe(20000);
    expect(intent.people).toBe(2);
    expect(intent.language).toBe("hinglish");
    expect(intent.needsFlights).toBe(true);
    expect(intent.needsTrains).toBe(true);
    expect(intent.needsPackages).toBe(true);
    expect(intent.needsItinerary).toBe(true);
  });

  it("handles English queries, solo/couple/friends, INR formats, and dates", () => {
    const soloGoa = extractTripIntent(
      "Only flights from Mumbai to Goa for 5d4n solo under ₹15,000 starting 2026-11-10",
    );
    expect(soloGoa.origin).toBe("Mumbai");
    expect(soloGoa.destination).toBe("Goa");
    expect(soloGoa.days).toBe(5);
    expect(soloGoa.people).toBe(1);
    expect(soloGoa.budgetInr).toBe(15000);
    expect(soloGoa.startDate).toBe("2026-11-10");
    expect(soloGoa.endDate).toBe("2026-11-14");
    expect(soloGoa.needsFlights).toBe(true);
    expect(soloGoa.needsTrains).toBe(false);
    expect(soloGoa.language).toBe("english");

    const kasolFriends = extractTripIntent(
      "Bangalore se Kasol do teen din 4 friends package batao",
    );
    expect(kasolFriends.origin).toBe("Bengaluru");
    expect(kasolFriends.destination).toBe("Kasol");
    expect(kasolFriends.days).toBe(3);
    expect(kasolFriends.people).toBe(4);
    expect(kasolFriends.needsPackages).toBe(true);
  });

  it("inherits missing origin/destination from conversation history", () => {
    const followUp = extractTripIntent("Train options for 3 days, 18k budget", [
      { role: "user", body: "Chennai to Hampi plan?" },
      { role: "assistant", body: "Sure, here is an overview." },
    ]);
    expect(followUp.origin).toBe("Chennai");
    expect(followUp.destination).toBe("Hampi");
    expect(followUp.days).toBe(3);
    expect(followUp.budgetInr).toBe(18000);
    expect(followUp.needsTrains).toBe(true);
    expect(followUp.needsFlights).toBe(false);

    const originReply = extractTripIntent("Delhi, 4 din", [
      { role: "user", body: "Sikkim jaana hai" },
      { role: "assistant", body: "Great! Kis city se chaloge aur kitne din?" },
    ]);
    expect(originReply.origin).toBe("Delhi");
    expect(originReply.destination).toBe("Sikkim");
    expect(originReply.days).toBe(4);
  });
});

describe("orchestrateTripContext", () => {
  it("runs tools in parallel and produces permit_alert, flights, trains, agent_packages, and itinerary_action cards", async () => {
    const intent = extractTripIntent(
      "Delhi se Sikkim jana hai 4 din ke liye 20k budget",
    );
    const result = await orchestrateTripContext({
      question: "Delhi se Sikkim jana hai 4 din ke liye 20k budget",
      intent,
    });

    expect(mockFindDestinationNotes).toHaveBeenCalledWith(
      "Delhi se Sikkim jana hai 4 din ke liye 20k budget",
      { destination: "Sikkim" },
    );
    expect(mockSearchPackages).toHaveBeenCalledWith(
      expect.objectContaining({
        destination: "Sikkim",
        days: 4,
        people: 2,
        maxBudgetInr: 20000,
      }),
    );

    const parsedCards = chatCardsSchema.parse(result.cards);
    const types = parsedCards.map((c) => c.type);
    expect(types).toContain("permit_alert");
    expect(types).toContain("flights");
    expect(types).toContain("trains");
    expect(types).toContain("agent_packages");
    expect(types).toContain("itinerary_action");

    const flightsCard = parsedCards.find((c) => c.type === "flights");
    expect(flightsCard?.originCode).toBe("DEL");
    expect(flightsCard?.destCode).toBe("IXB");
    expect(flightsCard?.deepLinks.length).toBeGreaterThanOrEqual(2);

    const trainsCard = parsedCards.find((c) => c.type === "trains");
    expect(trainsCard?.originCode).toBe("NDLS");
    expect(trainsCard?.destCode).toBe("NJP");

    const pkgCard = parsedCards.find((c) => c.type === "agent_packages");
    expect(pkgCard?.packages[0].slug).toBe("sikkim-express-gangtok-tsomgo");
    expect(pkgCard?.packages[0].verified).toBe(true);

    expect(result.references).toHaveLength(2);
    expect(result.references[0].sourceType).toBe("official");
    expect(result.references[1].sourceType).toBe("traveller_report");
  });

  it("includes regionalCircuit with Tsomgo/Nathula/Pelling for 4-day Gangtok/Sikkim and Lachung/Yumthang for 5-day", async () => {
    const fourDayQ = "Delhi se Gangtok jana hai 4 din ke liye";
    const fourDayIntent = extractTripIntent(fourDayQ);
    const fourDayRes = await orchestrateTripContext({
      question: fourDayQ,
      intent: fourDayIntent,
    });

    const fourDayCircuit = fourDayRes.groundedContext.regionalCircuit;
    expect(fourDayCircuit).not.toBeNull();
    expect(fourDayCircuit?.baseHub).toBe("Gangtok");
    const fourDayText = JSON.stringify(fourDayCircuit);
    expect(fourDayText).toContain("Tsomgo");
    expect(fourDayText).toContain("Nathula");
    expect(fourDayText).toContain("Pelling");

    const fourDayOffline = buildOfflineAnswer({
      question: fourDayQ,
      intent: fourDayIntent,
      orchestrated: fourDayRes,
    });
    expect(fourDayOffline).toContain("## 4-Day Delhi → Gangtok Itinerary");
    expect(fourDayOffline).toContain("Tsomgo");
    expect(fourDayOffline).toContain("Nathula");
    expect(fourDayOffline).toContain("Pelling");
    expect(fourDayOffline).toContain("### Estimated Budget Breakdown");

    const fiveDayQ = "5 days Sikkim trip from Kolkata";
    const fiveDayIntent = extractTripIntent(fiveDayQ);
    const fiveDayRes = await orchestrateTripContext({
      question: fiveDayQ,
      intent: fiveDayIntent,
    });

    const fiveDayText = JSON.stringify(fiveDayRes.groundedContext.regionalCircuit);
    expect(fiveDayText).toContain("Tsomgo");
    expect(fiveDayText).toContain("Nathula");
    expect(fiveDayText).toContain("Lachung");
    expect(fiveDayText).toContain("Yumthang");

    const fiveDayOffline = buildOfflineAnswer({
      question: fiveDayQ,
      intent: fiveDayIntent,
      orchestrated: fiveDayRes,
    });
    expect(fiveDayOffline).toContain("Lachung");
    expect(fiveDayOffline).toContain("Yumthang");
  });

  it("includes Cherrapunji, Nongriat, and Dawki in regionalCircuit and offline fallback for Shillong/Meghalaya", async () => {
    const q = "5 days Shillong trip from Delhi";
    const intent = extractTripIntent(q);
    const res = await orchestrateTripContext({ question: q, intent });

    const circuitText = JSON.stringify(res.groundedContext.regionalCircuit);
    expect(circuitText).toContain("Cherrapunji");
    expect(circuitText).toContain("Nongriat");
    expect(circuitText).toContain("Dawki");

    const offline = buildOfflineAnswer({
      question: q,
      intent,
      orchestrated: res,
    });
    expect(offline).toContain("Cherrapunji");
    expect(offline).toContain("Nongriat");
    expect(offline).toContain("Dawki");
  });

  it("resolves regional circuits across major Indian regions", () => {
    expect(getRegionalCircuit("Tawang", 6)?.permitLeadTime).toContain(
      "eilp.arunachal.gov.in",
    );
    const leh = getRegionalCircuit("Leh", 5);
    expect(JSON.stringify(leh)).toContain("Nubra");
    expect(JSON.stringify(leh)).toContain("Pangong");
    expect(JSON.stringify(getRegionalCircuit("Port Blair", 5))).toContain(
      "Havelock",
    );
    expect(JSON.stringify(getRegionalCircuit("Manali", 4))).toContain("Sissu");
    expect(JSON.stringify(getRegionalCircuit("Spiti", 6))).toContain("Kaza");
    expect(JSON.stringify(getRegionalCircuit("Kerala", 5))).toContain("Munnar");
    expect(JSON.stringify(getRegionalCircuit("Kashmir", 5))).toContain(
      "Gulmarg",
    );
    expect(JSON.stringify(getRegionalCircuit("Rajasthan", 5))).toContain(
      "Jaisalmer",
    );
  });
});

describe("selectLlmEndpoints", () => {
  it("prioritizes Gemini 3.5 Flash-Lite when GEMINI_API_KEY is set", () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
    process.env.AI_FALLBACK_ENABLED = "true";
    process.env.AI_FALLBACK_BASE_URL = "https://fallback.example.com/v1";

    const endpoints = selectLlmEndpoints();
    expect(endpoints[0]).toEqual({
      provider: "gemini",
      base: "https://generativelanguage.googleapis.com/v1beta/openai",
      model: "gemini-3.5-flash-lite",
      token: "test-gemini-key",
    });
    expect(endpoints[1].provider).toBe("fallback");
    expect(endpoints[2].provider).toBe("ollama");

    process.env.GEMINI_MODEL = "gemini-2.5-flash";
    expect(selectLlmEndpoints()[0].model).toBe("gemini-2.5-flash");
  });
});

function createChatMockDb(insertedPayloads: Record<string, unknown>[]) {
  return {
    from(table: string) {
      if (table === "conversations") {
        return {
          select() {
            return {
              match() {
                return {
                  maybeSingle: async () => ({
                    data: { id: CONV_ID },
                    error: null,
                  }),
                };
              },
            };
          },
        };
      }
      if (table === "messages") {
        return {
          select(_cols: string, opts?: { count?: string; head?: boolean }) {
            if (opts?.head) {
              return {
                eq() {
                  return this;
                },
                gte: async () => ({ count: 0, error: null }),
              };
            }
            return {
              eq() {
                return this;
              },
              order() {
                return this;
              },
              limit: async () => ({
                data: [
                  {
                    id: MSG_ID,
                    role: "assistant",
                    body: "Previous message",
                    cards: [
                      {
                        type: "permit_alert",
                        destination: "Sikkim",
                        permits: "PAP required",
                        bestMonths: "Mar–Jun",
                        avgDailyBudgetInr: 3500,
                      },
                    ],
                  },
                ],
                error: null,
              }),
            };
          },
          insert(payload: Record<string, unknown>) {
            insertedPayloads.push(payload);
            return {
              select() {
                return {
                  single: async () => ({
                    data: {
                      id: MSG_ID,
                      conversation_id: CONV_ID,
                      role: payload.role,
                      body: payload.body,
                      cards: payload.cards ?? [],
                      sources: payload.sources ?? null,
                    },
                    error: null,
                  }),
                };
              },
              then(resolve: (val: unknown) => void) {
                resolve({ data: null, error: null });
              },
            };
          },
        };
      }
      throw new Error(`Unexpected table ${table}`);
    },
  };
}

describe("chat orchestration & persistence", () => {
  it("calls Gemini Flash-Lite when GEMINI_API_KEY is configured and persists cards", async () => {
    process.env.GEMINI_API_KEY = "gm-key-123";
    process.env.OLLAMA_BASE_URL = "disabled";

    const insertedPayloads: Record<string, unknown>[] = [];
    mockAdmin.mockReturnValue(createChatMockDb(insertedPayloads));

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                answer:
                  "Official guidance [1]: North Sikkim ke liye PAP chahiye. Traveller report [2]: NJP se shared cab milegi.",
              }),
            },
          },
        ],
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = (await chat(
      USER_ID,
      "POST",
      CONV_ID,
      "",
      { message: "Delhi se Sikkim jana hai 4 din ke liye 20k budget" },
      new AbortController().signal,
    )) as Record<string, unknown>;

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(calledUrl).toBe(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    );
    const parsedBody = JSON.parse(String(calledInit.body));
    expect(parsedBody.model).toBe("gemini-3.5-flash-lite");
    expect(parsedBody.max_tokens).toBe(700);

    const assistantInsert = insertedPayloads.find(
      (p) => p.role === "assistant",
    );
    expect(assistantInsert).toBeDefined();
    expect(Array.isArray(assistantInsert?.cards)).toBe(true);
    expect((assistantInsert?.cards as unknown[]).length).toBeGreaterThanOrEqual(
      4,
    );

    expect(result.body).toContain("[1]");
    expect(result.cards).toEqual(assistantInsert?.cards);
    expect(Array.isArray(result.references)).toBe(true);
    expect(Array.isArray(result.tools)).toBe(true);
  });

  it("falls back gracefully with grounded summary + cards when no LLM is reachable", async () => {
    process.env.OLLAMA_BASE_URL = "http://127.0.0.1:11434/v1";

    const insertedPayloads: Record<string, unknown>[] = [];
    mockAdmin.mockReturnValue(createChatMockDb(insertedPayloads));

    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error("ECONNREFUSED")) as unknown as typeof fetch;

    const result = (await chat(
      USER_ID,
      "POST",
      CONV_ID,
      "",
      { message: "Delhi se Sikkim jana hai 4 din ke liye 20k budget" },
      new AbortController().signal,
    )) as Record<string, unknown>;

    expect(typeof result.body).toBe("string");
    expect(String(result.body)).toContain("Sikkim");
    expect(String(result.body)).toContain("Official Guidance");
    expect(String(result.body)).toContain("[1]");
    expect(Array.isArray(result.cards)).toBe(true);
    expect(parseChatCards(result.cards).length).toBeGreaterThanOrEqual(4);
  });

  it("returns parsed cards on GET conversation history", async () => {
    mockAdmin.mockReturnValue(createChatMockDb([]));
    const history = (await chat(
      USER_ID,
      "GET",
      CONV_ID,
      "",
      {},
      new AbortController().signal,
    )) as { cards: unknown[] }[];

    expect(history).toHaveLength(1);
    expect(history[0].cards).toHaveLength(1);
    expect((history[0].cards[0] as { type: string }).type).toBe("permit_alert");
  });

  it("buildOfflineAnswer handles empty destination with a warm conversational prompt", async () => {
    mockFindDestinationNotes.mockResolvedValue([]);
    mockSearch.mockResolvedValue({
      items: [],
      nextCursor: null,
      searchMode: "keyword",
    });
    const intent = extractTripIntent("hello");
    const orchestrated = await orchestrateTripContext({
      question: "hello",
      intent,
    });
    const text = buildOfflineAnswer({ question: "hello", intent, orchestrated });
    expect(text).toContain("Where are you thinking of travelling?");
    expect(text).not.toContain("unavailable");
  });

  it("buildOfflineAnswer stays concise and asks follow-up questions when details are missing", async () => {
    const intent = extractTripIntent("4 days Sikkim trip");
    const orchestrated = await orchestrateTripContext({
      question: "4 days Sikkim trip",
      intent,
    });
    const text = buildOfflineAnswer({
      question: "4 days Sikkim trip",
      intent,
      orchestrated,
    });
    expect(text).toContain("Which city are you travelling from?");
    expect(text).toContain("Which dates or month are you aiming for?");
    expect(text).toContain("To tailor this for you:");
  });
});

async function readNdjsonEvents(res: Response): Promise<Record<string, unknown>[]> {
  const text = await res.text();
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l) as Record<string, unknown>);
}

describe("streamChat NDJSON streaming", () => {
  it("emits meta cards immediately, streams SSE delta tokens with plain Markdown prompt, and persists on done", async () => {
    process.env.GEMINI_API_KEY = "gm-stream-key";
    process.env.OLLAMA_BASE_URL = "disabled";

    const insertedPayloads: Record<string, unknown>[] = [];
    mockAdmin.mockReturnValue(createChatMockDb(insertedPayloads));

    const encoder = new TextEncoder();
    const sseStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            'data: {"choices":[{"delta":{"content":"### Quick Sikkim Plan\\n"}}]}\n\n',
          ),
        );
        controller.enqueue(
          encoder.encode(
            'data: {"choices":[{"delta":{"content":"Gangtok + Tsomgo [1].\\n- Which month are you travelling?"}}]}\n\n',
          ),
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(sseStream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const response = await streamChat(
      USER_ID,
      CONV_ID,
      { message: "Delhi se Sikkim jana hai 4 din ke liye 20k budget" },
      new AbortController().signal,
    );

    expect(response.headers.get("content-type")).toBe(
      "application/x-ndjson; charset=utf-8",
    );
    expect(response.headers.get("cache-control")).toBe(
      "no-cache, no-transform",
    );

    const events = await readNdjsonEvents(response);
    expect(events[0].type).toBe("meta");
    expect(Array.isArray(events[0].cards)).toBe(true);
    expect((events[0].cards as unknown[]).length).toBeGreaterThanOrEqual(4);

    const deltas = events
      .filter((e) => e.type === "delta")
      .map((e) => e.text)
      .join("");
    expect(deltas).toContain("### Quick Sikkim Plan");
    expect(deltas).toContain("Gangtok + Tsomgo [1].");

    const doneEvent = events.find((e) => e.type === "done");
    expect(doneEvent).toBeDefined();
    expect((doneEvent?.message as Record<string, unknown>).id).toBe(MSG_ID);

    const [, calledInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(calledInit.body));
    expect(body.stream).toBe(true);
    expect(body.max_tokens).toBe(700);
    expect(body.response_format).toBeUndefined();

    const assistantInsert = insertedPayloads.find(
      (p) => p.role === "assistant",
    );
    expect(assistantInsert?.body).toContain("### Quick Sikkim Plan");
  });

  it("strips <think> blocks during SSE streaming and falls back cleanly if unreachable", async () => {
    process.env.OLLAMA_BASE_URL = "http://127.0.0.1:11434/v1";

    const insertedPayloads: Record<string, unknown>[] = [];
    mockAdmin.mockReturnValue(createChatMockDb(insertedPayloads));

    const encoder = new TextEncoder();
    const sseStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            'data: {"choices":[{"delta":{"content":"<think>internal reasoning</thi"}}]}\n\n',
          ),
        );
        controller.enqueue(
          encoder.encode(
            'data: {"choices":[{"delta":{"content":"nk>Short Gangtok + Nathula plan [1]."}}]}\n\n',
          ),
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(sseStream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      }),
    ) as unknown as typeof fetch;

    const res = await streamChat(
      USER_ID,
      CONV_ID,
      { message: "Sikkim 4 days" },
      new AbortController().signal,
    );
    const events = await readNdjsonEvents(res);
    const streamed = events
      .filter((e) => e.type === "delta")
      .map((e) => e.text)
      .join("");
    expect(streamed).toBe("Short Gangtok + Nathula plan [1].");
    expect(streamed).not.toContain("internal reasoning");

    // Now test unreachable fallback
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error("ECONNREFUSED")) as unknown as typeof fetch;

    const offlineRes = await streamChat(
      USER_ID,
      CONV_ID,
      { message: "Sikkim 4 days" },
      new AbortController().signal,
    );
    const offlineEvents = await readNdjsonEvents(offlineRes);
    expect(offlineEvents[0].type).toBe("meta");
    const offlineText = offlineEvents
      .filter((e) => e.type === "delta")
      .map((e) => e.text)
      .join("");
    expect(offlineText).toContain("Sikkim");
    expect(offlineEvents.some((e) => e.type === "done")).toBe(true);
  });

  it("skips noisy transit/package cards on casual greetings like 'hey' and gives a warm chat reply", async () => {
    process.env.GEMINI_API_KEY = "gm-stream-key";
    process.env.OLLAMA_BASE_URL = "disabled";

    const insertedPayloads: Record<string, unknown>[] = [];
    mockAdmin.mockReturnValue(createChatMockDb(insertedPayloads));

    const encoder = new TextEncoder();
    const sseStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            'data: {"choices":[{"delta":{"content":"Hey! Where are you thinking of heading — mountains, beaches, or a chill getaway?"}}]}\n\n',
          ),
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(sseStream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const response = await streamChat(
      USER_ID,
      CONV_ID,
      { message: "hey" },
      new AbortController().signal,
    );
    const events = await readNdjsonEvents(response);

    expect(mockFindDestinationNotes).not.toHaveBeenCalled();
    expect(mockSearch).not.toHaveBeenCalled();
    expect(mockSearchPackages).not.toHaveBeenCalled();

    expect(events[0]).toEqual({
      type: "meta",
      cards: [],
      references: [],
      tools: [],
    });

    const deltas = events
      .filter((e) => e.type === "delta")
      .map((e) => e.text)
      .join("");
    expect(deltas).toContain("Hey! Where are you thinking of heading");

    const [, calledInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(calledInit.body));
    expect(body.model).toBe("gemini-3.5-flash-lite");
    const lastMessage = body.messages[body.messages.length - 1];
    expect(lastMessage.content).toBe("hey");

    // Offline greeting also skips cards and avoids "model unavailable" error phrasing
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error("ECONNREFUSED")) as unknown as typeof fetch;

    const offlineGreeting = await streamChat(
      USER_ID,
      CONV_ID,
      { message: "hey" },
      new AbortController().signal,
    );
    const offlineEvents = await readNdjsonEvents(offlineGreeting);
    expect(offlineEvents[0]).toEqual({
      type: "meta",
      cards: [],
      references: [],
      tools: [],
    });
    const offlineText = offlineEvents
      .filter((e) => e.type === "delta")
      .map((e) => e.text)
      .join("");
    expect(offlineText).toContain("Where are you thinking of travelling?");
    expect(offlineText).not.toContain("unavailable");
  });

  it("searches KB + regional circuit and attaches grounded cards for 'Delhi se 4 din Sikkim'", async () => {
    process.env.GEMINI_API_KEY = "gm-stream-key";
    process.env.OLLAMA_BASE_URL = "disabled";

    const insertedPayloads: Record<string, unknown>[] = [];
    mockAdmin.mockReturnValue(createChatMockDb(insertedPayloads));

    const encoder = new TextEncoder();
    const sseStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            'data: {"choices":[{"delta":{"content":"### 4-Day Delhi se Sikkim Plan\\nGangtok + Tsomgo + Nathula + Pelling [1]."}}]}\n\n',
          ),
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(sseStream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const response = await streamChat(
      USER_ID,
      CONV_ID,
      { message: "Delhi se 4 din Sikkim" },
      new AbortController().signal,
    );
    const events = await readNdjsonEvents(response);

    expect(mockFindDestinationNotes).toHaveBeenCalledWith(
      "Delhi se 4 din Sikkim",
      { destination: "Sikkim" },
    );
    const meta = events[0];
    expect(meta.type).toBe("meta");
    const cards = parseChatCards(meta.cards);
    expect(cards.map((c) => c.type)).toEqual(
      expect.arrayContaining([
        "permit_alert",
        "flights",
        "trains",
        "agent_packages",
        "itinerary_action",
      ]),
    );
    expect((meta.references as unknown[]).length).toBeGreaterThanOrEqual(2);

    const [, calledInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(calledInit.body));
    const userPayload = JSON.parse(
      body.messages[body.messages.length - 1].content,
    );
    expect(userPayload.conversationStage).toBe("trip_details");
    expect(JSON.stringify(userPayload.groundedContext.regionalCircuit)).toContain(
      "Tsomgo",
    );
  });

  it("sets partial_info stage with KB & regionalCircuit teaser for 'Sikkim jaana hai'", async () => {
    process.env.GEMINI_API_KEY = "gm-stream-key";
    process.env.OLLAMA_BASE_URL = "disabled";

    const insertedPayloads: Record<string, unknown>[] = [];
    mockAdmin.mockReturnValue(createChatMockDb(insertedPayloads));

    const encoder = new TextEncoder();
    const sseStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            'data: {"choices":[{"delta":{"content":"Sikkim mast choice hai! Gangtok ke saath Tsomgo/Nathula aur Lachung/Yumthang zaroor cover karna [1]. Kis city se aur kitne din ka plan hai?"}}]}\n\n',
          ),
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(sseStream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const response = await streamChat(
      USER_ID,
      CONV_ID,
      { message: "Sikkim jaana hai" },
      new AbortController().signal,
    );
    const events = await readNdjsonEvents(response);

    expect(mockFindDestinationNotes).toHaveBeenCalledWith("Sikkim jaana hai", {
      destination: "Sikkim",
    });
    const [, calledInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(calledInit.body));
    const userPayload = JSON.parse(
      body.messages[body.messages.length - 1].content,
    );
    expect(userPayload.conversationStage).toBe("partial_info");
    expect(JSON.stringify(userPayload.groundedContext.regionalCircuit)).toContain(
      "Lachung",
    );
    expect(events.some((e) => e.type === "done")).toBe(true);
  });
});
