import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  directory,
  feed,
  getDestinationBackdropStyle,
  getDestinationOverview,
  matchesCommunityDestination,
  resolveCommunitySlug,
  resolveDestinationPhotoVariant,
  resolveHubSlug,
} from "./index";
import { DestinationSummaryCard } from "./destination-summary";

const { mockAdmin, mockSearchPackages, mockStories } = vi.hoisted(() => ({
  mockAdmin: vi.fn(),
  mockSearchPackages: vi.fn(),
  mockStories: vi.fn(),
}));

vi.mock("@/shared/admin", async () => {
  const actual =
    await vi.importActual<typeof import("@/shared/admin")>("@/shared/admin");
  return {
    ...actual,
    admin: mockAdmin,
  };
});

vi.mock("../agents", () => ({
  searchPackages: mockSearchPackages,
}));

vi.mock("../posts", () => ({
  stories: mockStories,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("destination slug resolution", () => {
  it("maps community slugs and aliases to canonical destination hub slugs", () => {
    expect(resolveHubSlug("arunachal")).toBe("arunachal-pradesh");
    expect(resolveHubSlug("spiti")).toBe("spiti-valley");
    expect(resolveHubSlug("goa")).toBe("goa");
    expect(resolveHubSlug("gangtok")).toBe("sikkim");
  });

  it("maps destination names, sub-places, and hub slugs to community slugs", () => {
    expect(resolveCommunitySlug("arunachal-pradesh")).toBe("arunachal");
    expect(resolveCommunitySlug("Arunachal Pradesh")).toBe("arunachal");
    expect(resolveCommunitySlug("Tawang")).toBe("arunachal");
    expect(resolveCommunitySlug("goa")).toBe("goa");
    expect(resolveCommunitySlug("Palolem, South Goa")).toBe("goa");
    expect(resolveCommunitySlug("gangtok")).toBe("sikkim");
    expect(resolveCommunitySlug("Spiti Valley, Himachal Pradesh")).toBe("spiti");
    expect(resolveCommunitySlug("Alappuzha")).toBe("kerala");
    expect(resolveCommunitySlug("White Rann, Bhuj")).toBe("kutch");
    expect(resolveCommunitySlug("Puducherry")).toBe("pondicherry");
    expect(resolveCommunitySlug("Mumbai", { fallbackIndia: true })).toBe(
      "indiatravel",
    );
  });

  it("uses word-boundary matching so unrelated words do not match", () => {
    expect(resolveCommunitySlug("bird watching")).toBeNull();
    expect(matchesCommunityDestination("goa", "Goalpost Resort")).toBe(false);
    expect(matchesCommunityDestination("sikkim", "Gangtok & Tsomgo")).toBe(
      true,
    );
  });
});

describe("getDestinationOverview", () => {
  beforeEach(() => {
    mockSearchPackages.mockResolvedValue([]);
    mockStories.mockResolvedValue([]);
  });

  it("loads hub stats, separates official and traveller notes, and attaches verified packages", async () => {
    const hubRow = {
      slug: "arunachal-pradesh",
      name: "Arunachal Pradesh",
      state: "Arunachal Pradesh",
      aliases: ["arunachal", "tawang", "ziro"],
      nearest_airports: [
        {
          code: "HGI",
          name: "Donyi Polo Airport (Itanagar)",
          distanceKm: 25,
          driveMinutes: 45,
        },
      ],
      nearest_stations: [
        {
          code: "NHL",
          name: "Naharlagun Railway Station",
          distanceKm: 15,
          driveMinutes: 30,
        },
      ],
      permits_required: "Mandatory Inner Line Permit (ILP) for Indian visitors.",
      best_months: [3, 4, 5, 10, 11],
      avoid_months: [6, 7, 8, 9],
      avg_daily_budget_inr: 4000,
      summary: "Eastern Himalayan frontier with Tawang Monastery and Sela Pass.",
      created_at: "2026-12-27T00:00:00Z",
    };

    const noteRows = [
      {
        id: "reddit-1kg37h4-tawang-cost",
        title: "Seven-day Guwahati to Tawang circuit",
        summary: "₹49,500 total across two people.",
        category: "itinerary",
        place: "arunachal-pradesh",
        related_place: "tawang",
        knowledge_sources: {
          url: "https://www.reddit.com/r/india_tourism/comments/1kg37h4/my_recent_trip_to_arunachal/",
          publisher: "Reddit",
          kind: "traveller_report",
          published_on: "2025-05-06",
          checked_on: "2026-12-27",
        },
      },
      {
        id: "arunachal-eilp-rules",
        title: "Mandatory eILP rules for Arunachal Pradesh",
        summary: "Indian nationals need a 15/30/60-day ILP.",
        category: "permits",
        place: "arunachal-pradesh",
        related_place: null,
        knowledge_sources: {
          url: "https://eilp.arunachal.gov.in/ilpInfo",
          publisher: "Arunachal Pradesh eILP",
          kind: "official",
          published_on: null,
          checked_on: "2026-12-27",
        },
      },
    ];

    const hubBuilder = {
      select: vi.fn().mockReturnThis(),
      in: vi.fn().mockResolvedValue({ data: [hubRow], error: null }),
    };
    const notesBuilder = {
      select: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({ data: noteRows, error: null }),
    };

    mockAdmin.mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === "destination_hubs") return hubBuilder;
        if (table === "knowledge_notes") return notesBuilder;
        throw new Error("Unexpected table: " + table);
      }),
    });

    mockSearchPackages.mockResolvedValue([
      {
        id: "22222222-2222-4222-8222-222222222204",
        agentId: "11111111-1111-4111-8111-111111111102",
        title: "Tawang Monastery & Sela Pass Expedition",
        slug: "tawang-monastery-sela-pass-expedition",
        destination: "Arunachal Pradesh",
        states: ["Arunachal Pradesh"],
        durationDays: 7,
        durationNights: 6,
        priceInrMinor: 3490000,
        priceInr: 34900,
        priceScope: "person",
        minPax: 2,
        maxPax: 8,
        inclusions: [],
        exclusions: [],
        highlights: [],
        itinerarySummary: [],
        bestMonths: [3, 4, 5, 10, 11],
        customizable: true,
        active: true,
        createdAt: "2026-12-27T00:00:00Z",
        agent: {
          id: "11111111-1111-4111-8111-111111111102",
          ownerUserId: null,
          name: "Khasi Hills Trailcraft",
          slug: "khasi-hills-trailcraft",
          city: "Shillong",
          statesCovered: ["Arunachal Pradesh"],
          verified: true,
          whatsapp: null,
          email: null,
          website: null,
          bio: "",
          ratingAvg: 4.7,
          active: true,
          createdAt: "2026-12-27T00:00:00Z",
        },
      },
    ]);

    const overview = await getDestinationOverview("arunachal");

    expect(overview).not.toBeNull();
    expect(overview?.communitySlug).toBe("arunachal");
    expect(overview?.hubSlug).toBe("arunachal-pradesh");
    expect(overview?.avgDailyBudgetInr).toBe(4000);
    expect(overview?.permitsRequired).toContain("Inner Line Permit");
    expect(overview?.officialNotes).toHaveLength(1);
    expect(overview?.officialNotes[0].id).toBe("arunachal-eilp-rules");
    expect(overview?.travellerNotes).toHaveLength(1);
    expect(overview?.travellerNotes[0].id).toBe("reddit-1kg37h4-tawang-cost");
    expect(overview?.notesByCategory.permits).toHaveLength(1);
    expect(overview?.packages).toHaveLength(1);
    expect(mockSearchPackages).toHaveBeenCalledWith({
      destination: "arunachal",
      limit: 3,
    });
  });

  it("returns null for non-destination communities with no hub or notes", async () => {
    const emptyQuery = {
      select: vi.fn().mockReturnThis(),
      in: vi.fn().mockResolvedValue({ data: [], error: null }),
      contains: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({ data: [], error: null }),
    };
    mockAdmin.mockReturnValue({
      from: vi.fn(() => emptyQuery),
    });

    const overview = await getDestinationOverview("solotravel");
    expect(overview).toBeNull();
  });

  it("renders DestinationSummaryCard with stat chips, permit alert, tips, and actions", () => {
    render(
      createElement(DestinationSummaryCard, {
        group: {
          slug: "sikkim",
          name: "Sikkim",
          description: "Gangtok and North Sikkim passes.",
          rules: "Share permit updates.",
          role: null,
          post_count: 4,
          members: [{ count: 12 }],
        },
        overview: {
          communitySlug: "sikkim",
          hubSlug: "sikkim",
          name: "Sikkim",
          state: "Sikkim",
          summary: "Alpine Himalayan state famed for Gangtok and Tsomgo Lake.",
          permitsRequired:
            "Indian citizens require a Protected Area Permit (PAP) for Tsomgo Lake and North Sikkim.",
          bestMonths: [3, 4, 5, 10, 11, 12],
          avoidMonths: [6, 7, 8, 9],
          avgDailyBudgetInr: 3500,
          nearestAirports: [
            {
              code: "IXB",
              name: "Bagdogra Airport",
              distanceKm: 124,
              driveMinutes: 240,
            },
          ],
          nearestStations: [
            {
              code: "NJP",
              name: "New Jalpaiguri Junction",
              distanceKm: 120,
              driveMinutes: 240,
            },
          ],
          officialNotes: [
            {
              id: "sikkim-pap",
              title: "Protected and Restricted Area Permits",
              summary: "Arrange Nathula permits via registered operators.",
              category: "permits",
              place: "sikkim",
              relatedPlace: "nathula-pass",
              url: "https://sikkimtourism.gov.in/pap",
              publisher: "Sikkim Tourism",
              kind: "official",
              publishedOn: null,
              checkedOn: "2026-12-27",
            },
          ],
          travellerNotes: [
            {
              id: "reddit-sikkim-cost",
              title: "Five-day Gangtok and Lachung budget",
              summary: "Roughly ₹12,500 per person for shared cabs and stays.",
              category: "budget",
              place: "sikkim",
              relatedPlace: "north-sikkim",
              url: "https://www.reddit.com/r/india_tourism/comments/1spcilp/sikkim_itinerary_with_nathula_pass_north_sikkim/",
              publisher: "Reddit",
              kind: "traveller_report",
              publishedOn: "2026-04-18",
              checkedOn: "2026-12-27",
            },
          ],
          notesByCategory: {},
          packages: [],
        },
      }),
    );

    expect(screen.getByText("INDIA DESTINATION HUB")).toBeTruthy();
    expect(screen.getByText("t/Sikkim")).toBeTruthy();
    expect(screen.getByText("4 stories")).toBeTruthy();
    expect(screen.getByText("12 members")).toBeTruthy();
    expect(screen.getByText("₹3,500/day")).toBeTruthy();
    expect(screen.getByText(/IXB · Bagdogra Airport/)).toBeTruthy();
    expect(screen.getByText(/NJP · New Jalpaiguri Junction/)).toBeTruthy();
    expect(screen.getByText(/Permit & Entry Alert/)).toBeTruthy();
    expect(screen.getByText("Official Guidance")).toBeTruthy();
    expect(screen.getByText("Traveller Insights")).toBeTruthy();
    expect(screen.getByText("Ask AI to plan Sikkim")).toBeTruthy();
    expect(screen.getByText("Browse Packages")).toBeTruthy();
  });
});

describe("community feed and directory", () => {
  it("falls back to destination-matched untagged posts when community_feed returns none", async () => {
    const postsQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      is: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({
        data: [
          {
            id: "post-goa-1",
            destination: "South Goa",
            title: "Quiet days in Palolem",
            tags: ["goa"],
          },
          {
            id: "post-other-1",
            destination: "Goalpost",
            title: "Unrelated sports arena",
            tags: [],
          },
        ],
        error: null,
      }),
    };

    mockAdmin.mockReturnValue({
      rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
      from: vi.fn(() => postsQuery),
    });

    mockStories.mockResolvedValue([{ id: "post-goa-1", title: "Quiet days in Palolem" }]);

    const result = await feed(
      undefined,
      new URLSearchParams({ community: "goa", mode: "latest" }),
    );

    expect(mockStories).toHaveBeenCalledWith(["post-goa-1"]);
    expect(result.items).toHaveLength(1);
    expect(result.nextCursor).toBeNull();
  });

  it("includes published post_count per community in directory()", async () => {
    const communitiesBuilder = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({
        data: [
          {
            slug: "goa",
            name: "Goa",
            description: "Beaches",
            rules: "",
            members: [{ count: 3 }],
          },
          {
            slug: "sikkim",
            name: "Sikkim",
            description: "Mountains",
            rules: "",
            members: [{ count: 5 }],
          },
        ],
        error: null,
      }),
    };
    const postsBuilder = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      not: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({
        data: [
          { community: "goa" },
          { community: "goa" },
          { community: "sikkim" },
        ],
        error: null,
      }),
    };

    mockAdmin.mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === "communities") return communitiesBuilder;
        if (table === "posts") return postsBuilder;
        throw new Error("Unexpected table: " + table);
      }),
    });

    const list = await directory();
    expect(list.find((g) => g.slug === "goa")?.post_count).toBe(2);
    expect(list.find((g) => g.slug === "sikkim")?.post_count).toBe(1);
  });
});

describe("destination photo sprite mapping", () => {
  it("maps Himalayan, coastal, waterfall, and unknown destinations cleanly", () => {
    expect(resolveDestinationPhotoVariant("sikkim")).toBe("sikkim");
    expect(resolveDestinationPhotoVariant("darjeeling")).toBe("sikkim");
    expect(resolveDestinationPhotoVariant("arunachal")).toBe("sikkim");
    expect(resolveDestinationPhotoVariant("himachal")).toBe("sikkim");
    expect(resolveDestinationPhotoVariant("ladakh")).toBe("ladakh");
    expect(resolveDestinationPhotoVariant("spiti")).toBe("ladakh");
    expect(resolveDestinationPhotoVariant("uttarakhand")).toBe("ladakh");
    expect(resolveDestinationPhotoVariant("kashmir")).toBe("ladakh");
    expect(resolveDestinationPhotoVariant("goa")).toBe("goa");
    expect(resolveDestinationPhotoVariant("andaman")).toBe("goa");
    expect(resolveDestinationPhotoVariant("kerala")).toBe("goa");
    expect(resolveDestinationPhotoVariant("gokarna")).toBe("goa");
    expect(resolveDestinationPhotoVariant("pondicherry")).toBe("goa");
    expect(resolveDestinationPhotoVariant("meghalaya")).toBe("meghalaya");
    expect(resolveDestinationPhotoVariant("coorg")).toBe("meghalaya");
    expect(resolveDestinationPhotoVariant("solotravel")).toBe("unknown");

    expect(getDestinationBackdropStyle("sikkim", "hero").backgroundPosition).toBe(
      "0% 16%",
    );
    expect(getDestinationBackdropStyle("goa", "card").backgroundPosition).toBe(
      "100% 0%",
    );
    expect(
      getDestinationBackdropStyle("meghalaya", "hero").backgroundPosition,
    ).toBe("0% 84%");
    expect(
      getDestinationBackdropStyle("ladakh", "hero").backgroundPosition,
    ).toBe("100% 84%");
    expect(
      String(getDestinationBackdropStyle("unknown", "hero").backgroundImage),
    ).toContain("linear-gradient");
  });
});
