import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/admin";
import {
  createAgent,
  createAgentSchema,
  createInquiry,
  createInquirySchema,
  createPackage,
  createPackageSchema,
  isAdmin,
  packageSearchSchema,
  searchPackages,
} from "./index";

const { mockAdmin } = vi.hoisted(() => ({
  mockAdmin: vi.fn(),
}));

vi.mock("@/shared/admin", async () => {
  const actual =
    await vi.importActual<typeof import("@/shared/admin")>("@/shared/admin");
  return {
    ...actual,
    admin: mockAdmin,
  };
});

const AGENT_ID_1 = "11111111-1111-4111-8111-111111111101";
const AGENT_ID_2 = "11111111-1111-4111-8111-111111111102";
const PKG_ID_1 = "22222222-2222-4222-8222-222222222201";
const PKG_ID_2 = "22222222-2222-4222-8222-222222222202";
const PKG_ID_3 = "22222222-2222-4222-8222-222222222203";
const USER_1 = "33333333-3333-4333-8333-333333333301";
const USER_2 = "33333333-3333-4333-8333-333333333302";
const CONV_1 = "44444444-4444-4444-8444-444444444401";

const SAMPLE_DB_PACKAGES = [
  {
    id: PKG_ID_1,
    agent_id: AGENT_ID_1,
    title: "North Sikkim & Gangtok Alpine Circuit",
    slug: "north-sikkim-gangtok-alpine-circuit",
    destination: "Sikkim",
    states: ["Sikkim"],
    duration_days: 6,
    duration_nights: 5,
    price_inr_minor: 2650000,
    price_scope: "person",
    min_pax: 2,
    max_pax: 10,
    inclusions: ["Stays", "PAP permits"],
    exclusions: ["Flights"],
    highlights: ["Gurudongmar Lake"],
    itinerary_summary: [
      { day: 1, title: "Arrival", details: "IXB to Gangtok" },
    ],
    best_months: [3, 4, 5, 10, 11, 12],
    customizable: true,
    active: true,
    created_at: "2026-12-01T00:00:00Z",
    travel_agents: {
      id: AGENT_ID_1,
      owner_user_id: USER_2,
      name: "Himalayan Canopy Expeditions",
      slug: "himalayan-canopy-expeditions",
      city: "Gangtok",
      states_covered: ["Sikkim", "West Bengal"],
      verified: true,
      whatsapp: "+91-98320-11204",
      email: "hello@himalayancanopy.in",
      website: "https://himalayancanopy.in",
      bio: "Sikkim specialists",
      rating_avg: 4.8,
      active: true,
      created_at: "2026-12-01T00:00:00Z",
    },
  },
  {
    id: PKG_ID_2,
    agent_id: AGENT_ID_1,
    title: "Darjeeling Tea Estates Slow Escape",
    slug: "darjeeling-tea-estates-slow-escape",
    destination: "Darjeeling",
    states: ["West Bengal"],
    duration_days: 4,
    duration_nights: 3,
    price_inr_minor: 1680000,
    price_scope: "person",
    min_pax: 2,
    max_pax: 8,
    inclusions: ["Tea cottage"],
    exclusions: ["Flights"],
    highlights: ["Tiger Hill"],
    itinerary_summary: [],
    best_months: [3, 4, 5, 10, 11],
    customizable: true,
    active: true,
    created_at: "2026-12-02T00:00:00Z",
    travel_agents: {
      id: AGENT_ID_1,
      owner_user_id: USER_2,
      name: "Himalayan Canopy Expeditions",
      slug: "himalayan-canopy-expeditions",
      city: "Gangtok",
      states_covered: ["Sikkim", "West Bengal"],
      verified: true,
      whatsapp: "+91-98320-11204",
      email: "hello@himalayancanopy.in",
      website: "https://himalayancanopy.in",
      bio: "Sikkim specialists",
      rating_avg: 4.8,
      active: true,
      created_at: "2026-12-01T00:00:00Z",
    },
  },
  {
    id: PKG_ID_3,
    agent_id: AGENT_ID_2,
    title: "Shimla to Kaza Full Spiti Loop",
    slug: "shimla-kaza-spiti-loop",
    destination: "Spiti Valley",
    states: ["Himachal Pradesh"],
    duration_days: 8,
    duration_nights: 7,
    price_inr_minor: 3100000,
    price_scope: "person",
    min_pax: 4,
    max_pax: 12,
    inclusions: ["4x4 SUV"],
    exclusions: ["Flights"],
    highlights: ["Key Gompa"],
    itinerary_summary: [],
    best_months: [6, 7, 8, 9],
    customizable: true,
    active: true,
    created_at: "2026-12-03T00:00:00Z",
    travel_agents: {
      id: AGENT_ID_2,
      owner_user_id: null,
      name: "Trans-Himalaya Overland",
      slug: "trans-himalaya-overland",
      city: "Leh",
      states_covered: ["Ladakh", "Himachal Pradesh"],
      verified: true,
      whatsapp: null,
      email: null,
      website: null,
      bio: "Overland specialists",
      rating_avg: 4.9,
      active: true,
      created_at: "2026-12-01T00:00:00Z",
    },
  },
];

function createQueryChain(result: { data: unknown; error: unknown }) {
  const chain: Record<string, unknown> = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    in: vi.fn(() => chain),
    order: vi.fn(() => chain),
    maybeSingle: vi.fn(async () => result),
    single: vi.fn(async () => result),
    insert: vi.fn(() => chain),
    then: (onFulfilled: (val: typeof result) => unknown) =>
      Promise.resolve(result).then(onFulfilled),
  };
  return chain;
}

describe("agents feature schemas", () => {
  it("parses packageSearchSchema and strips empty query strings", () => {
    const parsed = packageSearchSchema.parse({
      destination: "  Sikkim  ",
      days: "",
      people: "4",
      maxBudgetInr: "30000",
      month: "10",
    });
    expect(parsed).toEqual({
      destination: "Sikkim",
      days: undefined,
      people: 4,
      maxBudgetInr: 30000,
      month: 10,
      limit: 20,
    });
    expect(packageSearchSchema.safeParse({ month: 13 }).success).toBe(false);
    expect(packageSearchSchema.safeParse({ days: 0 }).success).toBe(false);
  });

  it("validates createInquirySchema", () => {
    const valid = createInquirySchema.parse({
      packageId: PKG_ID_1,
      originCity: "Bengaluru",
      travelStart: "2027-04-12",
      pax: 3,
      budgetInr: 28000,
      notes: "Need veg meals",
    });
    expect(valid.pax).toBe(3);
    expect(
      createInquirySchema.safeParse({
        packageId: "not-a-uuid",
        originCity: "Delhi",
      }).success,
    ).toBe(false);
    expect(
      createInquirySchema.safeParse({
        packageId: PKG_ID_1,
        originCity: "A",
        pax: 50,
      }).success,
    ).toBe(false);
  });

  it("validates createAgentSchema and createPackageSchema constraints", () => {
    expect(
      createAgentSchema.safeParse({
        name: "Test Travels",
        slug: "test-travels",
        city: "Leh",
        statesCovered: ["Ladakh"],
        website: "javascript:alert(1)",
      }).success,
    ).toBe(false);

    const validAgent = createAgentSchema.parse({
      name: "Test Travels",
      slug: "test-travels",
      city: "Leh",
      statesCovered: ["Ladakh"],
      website: "https://testtravels.in",
    });
    expect(validAgent.verified).toBe(true);

    expect(
      createPackageSchema.safeParse({
        agentId: AGENT_ID_1,
        title: "Invalid Pax Package",
        slug: "invalid-pax",
        destination: "Goa",
        states: ["Goa"],
        durationDays: 4,
        durationNights: 3,
        priceInr: 15000,
        minPax: 6,
        maxPax: 2,
      }).success,
    ).toBe(false);
  });
});

describe("searchPackages", () => {
  beforeEach(() => {
    mockAdmin.mockReturnValue({
      from: vi.fn(() =>
        createQueryChain({ data: SAMPLE_DB_PACKAGES, error: null }),
      ),
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("filters by destination and state substring case-insensitively", async () => {
    const byDest = await searchPackages({ destination: "sikkim" });
    expect(byDest.map((p) => p.id)).toEqual([PKG_ID_1]);

    const byState = await searchPackages({ destination: "west bengal" });
    expect(byState.map((p) => p.id)).toEqual([PKG_ID_2]);
  });

  it("filters by maxBudgetInr (minor units), days (±2), people, and month", async () => {
    const under20k = await searchPackages({ maxBudgetInr: 20000 });
    expect(under20k.map((p) => p.id)).toEqual([PKG_ID_2]);

    const around5Days = await searchPackages({ days: 5 });
    expect(around5Days.map((p) => p.id)).toEqual([PKG_ID_1, PKG_ID_2]);

    const forTwo = await searchPackages({ people: 2 });
    expect(forTwo.map((p) => p.id)).toEqual([PKG_ID_1, PKG_ID_2]);

    const julyOnly = await searchPackages({ month: 7 });
    expect(julyOnly.map((p) => p.id)).toEqual([PKG_ID_3]);
  });
});

describe("createInquiry ownership and validation", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("requires an authenticated user", async () => {
    await expect(
      createInquiry("", { packageId: PKG_ID_1, originCity: "Delhi" }),
    ).rejects.toMatchObject({ status: 401 });
  });

  it("rejects missing or inactive packages", async () => {
    mockAdmin.mockReturnValue({
      from: vi.fn(() => createQueryChain({ data: null, error: null })),
    });

    await expect(
      createInquiry(USER_1, { packageId: PKG_ID_1, originCity: "Mumbai" }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("rejects inquiries referencing another user's conversation", async () => {
    mockAdmin.mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === "agent_packages") {
          return createQueryChain({
            data: { id: PKG_ID_1, agent_id: AGENT_ID_1, active: true },
            error: null,
          });
        }
        if (table === "conversations") {
          return createQueryChain({
            data: { id: CONV_1, user_id: USER_2 },
            error: null,
          });
        }
        return createQueryChain({ data: null, error: null });
      }),
    });

    await expect(
      createInquiry(USER_1, {
        packageId: PKG_ID_1,
        originCity: "Mumbai",
        conversationId: CONV_1,
      }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("inserts inquiry with server-derived user_id and pkg.agent_id", async () => {
    const insertSpy = vi.fn(() =>
      createQueryChain({
        data: {
          id: "55555555-5555-4555-8555-555555555501",
          package_id: PKG_ID_1,
          agent_id: AGENT_ID_1,
          user_id: USER_1,
          origin_city: "Pune",
          travel_start: "2027-05-01",
          pax: 2,
          budget_inr_minor: 2500000,
          notes: "Window seat",
          conversation_id: null,
          status: "new",
          created_at: "2026-12-27T00:00:00Z",
        },
        error: null,
      }),
    );

    mockAdmin.mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === "agent_packages") {
          return createQueryChain({
            data: { id: PKG_ID_1, agent_id: AGENT_ID_1, active: true },
            error: null,
          });
        }
        return { insert: insertSpy };
      }),
    });

    const created = await createInquiry(USER_1, {
      packageId: PKG_ID_1,
      originCity: "Pune",
      travelStart: "2027-05-01",
      pax: 2,
      budgetInr: 25000,
      notes: "Window seat",
    });

    expect(insertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        package_id: PKG_ID_1,
        agent_id: AGENT_ID_1,
        user_id: USER_1,
        budget_inr_minor: 2500000,
      }),
    );
    expect(created.userId).toBe(USER_1);
    expect(created.agentId).toBe(AGENT_ID_1);
    expect(created.budgetInr).toBe(25000);
  });
});

describe("admin and owner authorization", () => {
  const prevAdmins = process.env.ADMIN_USER_IDS;

  beforeEach(() => {
    process.env.ADMIN_USER_IDS = `${USER_1},99999999-9999-4999-8999-999999999999`;
  });

  afterEach(() => {
    process.env.ADMIN_USER_IDS = prevAdmins;
    vi.clearAllMocks();
  });

  it("checks ADMIN_USER_IDS correctly", () => {
    expect(isAdmin(USER_1)).toBe(true);
    expect(isAdmin(USER_2)).toBe(false);
    expect(isAdmin("")).toBe(false);
  });

  it("blocks non-admins from createAgent and allows admins", async () => {
    await expect(
      createAgent(USER_2, {
        name: "Unauthorized Agency",
        slug: "unauthorized-agency",
        city: "Delhi",
        statesCovered: ["Delhi"],
      }),
    ).rejects.toMatchObject({ status: 403 });

    mockAdmin.mockReturnValue({
      from: vi.fn(() =>
        createQueryChain({
          data: {
            id: AGENT_ID_1,
            owner_user_id: null,
            name: "Admin Agency",
            slug: "admin-agency",
            city: "Gangtok",
            states_covered: ["Sikkim"],
            verified: true,
            whatsapp: null,
            email: null,
            website: null,
            bio: "",
            rating_avg: 4.5,
            active: true,
            created_at: "2026-12-27T00:00:00Z",
          },
          error: null,
        }),
      ),
    });

    const agent = await createAgent(USER_1, {
      name: "Admin Agency",
      slug: "admin-agency",
      city: "Gangtok",
      statesCovered: ["Sikkim"],
    });
    expect(agent.slug).toBe("admin-agency");
  });

  it("allows admin or agent owner in createPackage and blocks others", async () => {
    const ownedAgent = {
      ...SAMPLE_DB_PACKAGES[0].travel_agents,
      owner_user_id: USER_2,
    };
    const insertedPkg = {
      ...SAMPLE_DB_PACKAGES[0],
      price_inr_minor: 2200000,
    };

    mockAdmin.mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === "travel_agents") {
          return createQueryChain({ data: ownedAgent, error: null });
        }
        return createQueryChain({ data: insertedPkg, error: null });
      }),
    });

    const validPackageInput = {
      agentId: AGENT_ID_1,
      title: "Sikkim Express",
      slug: "sikkim-express",
      destination: "Sikkim",
      states: ["Sikkim"],
      durationDays: 5,
      durationNights: 4,
      priceInr: 22000,
      priceScope: "person" as const,
      minPax: 2,
      maxPax: 8,
    };

    // Unrelated user blocked
    await expect(
      createPackage("77777777-7777-4777-8777-777777777707", validPackageInput),
    ).rejects.toMatchObject({ status: 403 });

    // Agent owner allowed
    const byOwner = await createPackage(USER_2, validPackageInput);
    expect(byOwner.priceInr).toBe(22000);

    // Site admin allowed
    const byAdmin = await createPackage(USER_1, validPackageInput);
    expect(byAdmin.priceInrMinor).toBe(2200000);
  });
});
