import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const embedMock = vi.fn();

vi.mock("@/shared/admin", () => ({
  admin: () => ({ rpc: rpcMock }),
}));

vi.mock("../search", () => ({
  embed: (...args: unknown[]) => embedMock(...args),
}));

import { findDestinationNotes, sourceUrl } from "./index";

const sampleNote = {
  id: "sikkim-pap-foreigners",
  title: "Protected and Restricted Area Permits for Sikkim",
  excerpt:
    "Sikkim Tourism states foreign travellers can request a Protected Area Permit alongside an Indian visa.",
  url: "https://sikkimtourism.gov.in/pap",
  publisher: "Sikkim Tourism",
  kind: "official" as const,
  published_on: null,
  checked_on: "2026-12-27",
  place: "Sikkim",
  related_place: "Nathula Pass",
  relation: "has_stop" as const,
  category: "permits" as const,
};

describe("findDestinationNotes", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    embedMock.mockReset();
  });

  it("stays backwards-compatible when called with only a question", async () => {
    embedMock.mockResolvedValueOnce(null);
    rpcMock.mockResolvedValueOnce({ data: [sampleNote], error: null });

    const result = await findDestinationNotes("Do I need a permit for Sikkim?");

    expect(embedMock).toHaveBeenCalledWith(
      "Do I need a permit for Sikkim?",
      "query",
    );
    expect(rpcMock).toHaveBeenCalledWith("find_destination_notes", {
      question: "Do I need a permit for Sikkim?",
    });
    expect(result).toEqual([sampleNote]);
  });

  it("defaults missing category from legacy RPC rows to general", async () => {
    embedMock.mockRejectedValueOnce(new Error("Embedding disabled"));
    const legacyRow = { ...sampleNote };
    delete (legacyRow as { category?: string }).category;
    rpcMock.mockResolvedValueOnce({ data: [legacyRow], error: null });

    const result = await findDestinationNotes("Sikkim info");

    expect(result[0]?.category).toBe("general");
  });

  it("passes destination and category filters and filters mismatched categories", async () => {
    const vector = Array.from({ length: 384 }, (_, i) => i * 0.001);
    embedMock.mockResolvedValueOnce(vector);
    rpcMock.mockResolvedValueOnce({
      data: [
        sampleNote,
        {
          ...sampleNote,
          id: "sikkim-airports",
          category: "transport",
        },
      ],
      error: null,
    });

    const result = await findDestinationNotes("entry rules", {
      destination: " Sikkim ",
      category: "permits",
    });

    expect(embedMock).toHaveBeenCalledWith("Sikkim entry rules", "query");
    expect(rpcMock).toHaveBeenCalledWith("find_destination_notes", {
      question: "entry rules",
      query_vector: JSON.stringify(vector),
      destination_filter: "Sikkim",
      category_filter: "permits",
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("sikkim-pap-foreigners");
  });

  it("rejects invalid category options and propagates RPC errors", async () => {
    await expect(
      findDestinationNotes("permits", {
        category: "invalid_category" as never,
      }),
    ).rejects.toThrow();
    expect(rpcMock).not.toHaveBeenCalled();

    embedMock.mockResolvedValueOnce(null);
    const dbError = new Error("RPC failure");
    rpcMock.mockResolvedValueOnce({ data: null, error: dbError });
    await expect(findDestinationNotes("Ladakh")).rejects.toThrow("RPC failure");
  });

  it("validates HTTPS source URLs without credentials", () => {
    expect(sourceUrl.safeParse("https://sikkimtourism.gov.in/pap").success).toBe(
      true,
    );
    expect(sourceUrl.safeParse("http://sikkimtourism.gov.in/pap").success).toBe(
      false,
    );
    expect(
      sourceUrl.safeParse("https://user:pass@sikkimtourism.gov.in/pap").success,
    ).toBe(false);
  });
});
