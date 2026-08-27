import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { toDigitsOnlyPatentNumber, lookupPatentHorizonEnrichment } from "@/lib/enrichment/patentHorizonLookup";

describe("toDigitsOnlyPatentNumber", () => {
  it("strips the US prefix and kind code from a Google-Patents-style number", () => {
    expect(toDigitsOnlyPatentNumber("US6285999B1")).toBe("6285999");
    expect(toDigitsOnlyPatentNumber("US11246866B2")).toBe("11246866");
    expect(toDigitsOnlyPatentNumber("US8046721B2")).toBe("8046721");
  });

  it("handles a number with no kind code", () => {
    expect(toDigitsOnlyPatentNumber("US6285999")).toBe("6285999");
  });

  it("handles a bare digits-only number unchanged", () => {
    expect(toDigitsOnlyPatentNumber("6285999")).toBe("6285999");
  });
});

describe("lookupPatentHorizonEnrichment", () => {
  const originalUrl = process.env.PATENT_HORIZON_INTERNAL_API_URL;
  const originalKey = process.env.PATENT_HORIZON_INTERNAL_API_KEY;

  beforeEach(() => {
    process.env.PATENT_HORIZON_INTERNAL_API_URL = "http://localhost:9999";
    process.env.PATENT_HORIZON_INTERNAL_API_KEY = "test-key";
  });

  afterEach(() => {
    process.env.PATENT_HORIZON_INTERNAL_API_URL = originalUrl;
    process.env.PATENT_HORIZON_INTERNAL_API_KEY = originalKey;
    vi.restoreAllMocks();
  });

  it("returns null (never throws) when the request fails outright", async () => {
    vi.spyOn(global, "fetch").mockRejectedValue(new Error("simulated network error"));
    const result = await lookupPatentHorizonEnrichment("US6285999B1");
    expect(result).toBeNull();
  });

  it("returns null on a non-200 response", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response("nope", { status: 500 }));
    const result = await lookupPatentHorizonEnrichment("US6285999B1");
    expect(result).toBeNull();
  });

  it("returns null when the env vars aren't configured (fails open, not an error)", async () => {
    delete process.env.PATENT_HORIZON_INTERNAL_API_URL;
    const result = await lookupPatentHorizonEnrichment("US6285999B1");
    expect(result).toBeNull();
  });

  it("returns the parsed data on a successful response", async () => {
    const payload = { data: { patentNumber: "6285999", matches: [] } };
    vi.spyOn(global, "fetch").mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }));
    const result = await lookupPatentHorizonEnrichment("US6285999B1");
    expect(result).toEqual(payload.data);
  });
});
