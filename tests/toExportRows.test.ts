import { describe, it, expect } from "vitest";
import { analysisToExportRows, EXPORT_DISCLAIMER } from "@/lib/export/toExportRows";
import type { Analysis } from "@/generated/prisma/client";

function fakeAnalysis(overrides: Partial<Analysis>): Analysis {
  return {
    id: "test-id",
    userId: "test-user",
    mode: "COMPARISON",
    status: "COMPLETE",
    inputSummary: {},
    promptVersion: "test",
    modelId: "test",
    result: null,
    claimElementBreakdown: null,
    regulatoryEnrichment: null,
    inputTokens: null,
    outputTokens: null,
    apiCostUsdCents: null,
    priceChargedUsdCents: null,
    errorMessage: null,
    createdAt: new Date("2026-08-27T12:00:00Z"),
    updatedAt: new Date("2026-08-27T12:00:00Z"),
    ...overrides,
  } as Analysis;
}

describe("analysisToExportRows", () => {
  it("is a pure function of already-stored data — no DB or Claude call, always includes the disclaimer", () => {
    const analysis = fakeAnalysis({
      inputSummary: { subject: { identifier: "US1000000", title: "Subject" }, references: [] },
      result: {
        type: "briefing",
        declinedReason: null,
        patentSummaries: [{ patentIdentifier: "US1000000", title: "Subject", plainLanguageSummary: "It's a widget." }],
        relatedConcepts: [],
        technicalBackground: null,
        worthCloserLook: [],
        referenceCoverage: null,
        elementComparison: null,
      },
    });

    const data = analysisToExportRows(analysis);
    expect(data.disclaimer).toBe(EXPORT_DISCLAIMER);
    expect(data.title).toContain("US1000000");
    expect(data.patentSummaries).toHaveLength(1);
  });

  it("flattens relatedConcepts into one row per claim-language excerpt when elementComparison is absent (backward compat)", () => {
    const analysis = fakeAnalysis({
      inputSummary: {
        subject: { identifier: "US1000000", title: null },
        references: [{ identifier: "US2000000", title: null }],
      },
      result: {
        type: "briefing",
        declinedReason: null,
        patentSummaries: [],
        relatedConcepts: [
          {
            concept: "Weighted scoring",
            explanation: "Both adjust a score based on a weighting factor.",
            claimLanguage: [
              { patentIdentifier: "US1000000", excerpt: "adjusting the score..." },
              { patentIdentifier: "US2000000", excerpt: "modifying a weight..." },
            ],
          },
        ],
        technicalBackground: null,
        worthCloserLook: [],
        referenceCoverage: [{ referenceIdentifier: "US2000000", hasNotableOverlap: true, note: "Overlap found." }],
        elementComparison: null,
      },
    });

    const data = analysisToExportRows(analysis);
    expect(data.rows).toHaveLength(2);
    expect(data.rows[0].referenceLabel).toBe("US1000000");
    expect(data.rows[1].referenceLabel).toBe("US2000000");
    expect(data.rows.every((r) => r.explanation.includes("Weighted scoring"))).toBe(true);
    expect(data.referenceCoverage).toHaveLength(1);
  });

  it("prefers elementComparison over relatedConcepts when both are present", () => {
    const analysis = fakeAnalysis({
      result: {
        type: "briefing",
        declinedReason: null,
        patentSummaries: [],
        relatedConcepts: [
          { concept: "Should not appear", explanation: "x", claimLanguage: [{ patentIdentifier: "US2000000", excerpt: "narrative version" }] },
        ],
        technicalBackground: null,
        worthCloserLook: [],
        referenceCoverage: null,
        elementComparison: [
          {
            subjectElementNumber: 1,
            subjectElementText: "obtaining a plurality of documents",
            explanation: "Requires gathering more than one document.",
            matches: [{ referenceIdentifier: "US2000000", elementText: "receiving a set of records" }],
          },
          {
            subjectElementNumber: 2,
            subjectElementText: "assigning a score",
            explanation: "Requires computing a score.",
            matches: [],
          },
        ],
      },
    });

    const data = analysisToExportRows(analysis);
    expect(data.rows).toHaveLength(2);
    expect(data.rows[0].claimLanguage).toContain("obtaining a plurality of documents");
    expect(data.rows[0].explanation).toContain("receiving a set of records");
    expect(data.rows[1].referenceLabel).toBe("—"); // no-match row still present, not dropped
    expect(data.rows.some((r) => r.explanation.includes("Should not appear"))).toBe(false);
  });

  it("never includes a score/strength/likelihood field — export changes presentation, not substance", () => {
    const analysis = fakeAnalysis({
      result: {
        type: "briefing",
        declinedReason: null,
        patentSummaries: [],
        relatedConcepts: [
          {
            concept: "X",
            explanation: "Y",
            claimLanguage: [{ patentIdentifier: "US1000000", excerpt: "Z" }],
          },
        ],
        technicalBackground: null,
        worthCloserLook: [],
        referenceCoverage: null,
        elementComparison: null,
      },
    });

    const data = analysisToExportRows(analysis);
    const serialized = JSON.stringify(data).toLowerCase();
    expect(serialized).not.toContain("score");
    expect(serialized).not.toContain("strength");
    expect(serialized).not.toContain("likelihood");
    expect(serialized).not.toContain("risk");
  });

  it("renders a declined analysis as its decline reason, not a briefing", () => {
    const analysis = fakeAnalysis({
      result: {
        type: "declined",
        declinedReason: "That's an infringement question.",
        patentSummaries: null,
        relatedConcepts: null,
        technicalBackground: null,
        worthCloserLook: null,
        referenceCoverage: null,
        elementComparison: null,
      },
    });

    const data = analysisToExportRows(analysis);
    expect(data.declinedReason).toBe("That's an infringement question.");
    expect(data.rows).toHaveLength(0);
  });

  it("carries regulatoryEnrichment through unchanged, even on a declined analysis", () => {
    const enrichment = {
      US1000000: {
        patentNumber: "1000000",
        matches: [
          {
            associatedProduct: { type: "drug" as const, name: "Example Brand (example)" },
            patent: {
              useCode: null,
              coversDrugSubstance: true,
              coversDrugProduct: false,
              nominalExpiryDate: "2030-01-01",
              effectiveExpiryDate: "2031-06-01",
              expiryAdjustmentDays: 517,
            },
            exclusivities: [],
            paragraphIVHistory: { hasChallenges: false, challenges: [] },
            litigation: { hasCases: false, cases: [] },
          },
        ],
      },
    };
    const analysis = fakeAnalysis({
      regulatoryEnrichment: enrichment,
      result: {
        type: "declined",
        declinedReason: "x",
        patentSummaries: null,
        relatedConcepts: null,
        technicalBackground: null,
        worthCloserLook: null,
        referenceCoverage: null,
        elementComparison: null,
      },
    });

    const data = analysisToExportRows(analysis);
    expect(data.regulatoryEnrichment).toEqual(enrichment);
  });
});
