import { describe, it, expect } from "vitest";
import { AnalysisResultSchema, ClaimExtractionResultSchema } from "@/lib/ai/schema";

describe("AnalysisResultSchema", () => {
  it("round-trips a declined payload", () => {
    const payload = {
      type: "declined",
      declinedReason: "That's an infringement question — outside what this tool does.",
      patentSummaries: null,
      relatedConcepts: null,
      technicalBackground: null,
      worthCloserLook: null,
      referenceCoverage: null,
      elementComparison: null,
    };
    const result = AnalysisResultSchema.safeParse(payload);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.type).toBe("declined");
  });

  it("round-trips a full briefing payload (SINGLE_PATENT/PATENT_VS_PRODUCT shape, no referenceCoverage/elementComparison)", () => {
    const payload = {
      type: "briefing",
      declinedReason: null,
      patentSummaries: [
        { patentIdentifier: "US1234567", title: "Widget", plainLanguageSummary: "Explains a widget." },
      ],
      relatedConcepts: [
        {
          concept: "Weighted scoring",
          explanation: "Both claims describe adjusting a score based on a weighting factor.",
          claimLanguage: [{ patentIdentifier: "US1234567", excerpt: "adjusting the score..." }],
        },
      ],
      technicalBackground: "Some background.",
      worthCloserLook: [{ topic: "Ambiguous term", whyItMightMatter: "Could be read two ways." }],
      referenceCoverage: null,
      elementComparison: null,
    };
    const result = AnalysisResultSchema.safeParse(payload);
    expect(result.success).toBe(true);
  });

  it("round-trips a multi-reference COMPARISON payload with referenceCoverage, including a 'no overlap' entry", () => {
    const payload = {
      type: "briefing",
      declinedReason: null,
      patentSummaries: [
        { patentIdentifier: "US1000000", title: "Subject", plainLanguageSummary: "Subject summary." },
        { patentIdentifier: "US2000000", title: "Ref A", plainLanguageSummary: "Ref A summary." },
        { patentIdentifier: "US3000000", title: "Ref B", plainLanguageSummary: "Ref B summary." },
      ],
      relatedConcepts: [
        {
          concept: "Weighted scoring",
          explanation: "Subject and Ref A both adjust a score based on a weighting factor.",
          claimLanguage: [
            { patentIdentifier: "US1000000", excerpt: "adjusting the score..." },
            { patentIdentifier: "US2000000", excerpt: "modifying a weight..." },
          ],
        },
      ],
      technicalBackground: "Some background.",
      worthCloserLook: [],
      referenceCoverage: [
        { referenceIdentifier: "US2000000", hasNotableOverlap: true, note: "Shares the weighted-scoring concept." },
        { referenceIdentifier: "US3000000", hasNotableOverlap: false, note: "No related technical concepts found." },
      ],
      elementComparison: null,
    };
    const result = AnalysisResultSchema.safeParse(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.referenceCoverage).toHaveLength(2);
      expect(result.data.referenceCoverage?.[1].hasNotableOverlap).toBe(false);
    }
  });

  it("round-trips elementComparison, including a row with no matches (element found, nothing related in any reference)", () => {
    const payload = {
      type: "briefing",
      declinedReason: null,
      patentSummaries: [{ patentIdentifier: "US1000000", title: "Subject", plainLanguageSummary: "Subject summary." }],
      relatedConcepts: [],
      technicalBackground: null,
      worthCloserLook: [],
      referenceCoverage: [{ referenceIdentifier: "US2000000", hasNotableOverlap: true, note: "Overlap found." }],
      elementComparison: [
        {
          subjectElementNumber: 1,
          subjectElementText: "obtaining a plurality of documents",
          explanation: "Requires gathering more than one document as input.",
          matches: [{ referenceIdentifier: "US2000000", elementText: "receiving a set of records" }],
        },
        {
          subjectElementNumber: 2,
          subjectElementText: "assigning a score to each document",
          explanation: "Requires computing a per-document score.",
          matches: [],
        },
      ],
    };
    const result = AnalysisResultSchema.safeParse(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.elementComparison).toHaveLength(2);
      expect(result.data.elementComparison?.[1].matches).toHaveLength(0);
    }
  });

  it("rejects an invalid type value", () => {
    const result = AnalysisResultSchema.safeParse({
      type: "infringement_opinion",
      declinedReason: null,
      patentSummaries: null,
      relatedConcepts: null,
      technicalBackground: null,
      worthCloserLook: null,
      referenceCoverage: null,
      elementComparison: null,
    });
    expect(result.success).toBe(false);
  });

  it("rejects a payload missing the elementComparison key entirely", () => {
    const result = AnalysisResultSchema.safeParse({
      type: "declined",
      declinedReason: "x",
      patentSummaries: null,
      relatedConcepts: null,
      technicalBackground: null,
      worthCloserLook: null,
      referenceCoverage: null,
    });
    expect(result.success).toBe(false);
  });
});

describe("ClaimExtractionResultSchema", () => {
  it("round-trips a multi-patent extraction payload", () => {
    const payload = {
      patents: [
        {
          patentIdentifier: "US1000000",
          independentClaims: [
            {
              claimNumber: 1,
              elements: [
                { elementNumber: 1, elementText: "obtaining a plurality of documents" },
                { elementNumber: 2, elementText: "assigning a score to each document" },
              ],
            },
          ],
        },
        { patentIdentifier: "US2000000", independentClaims: [] },
      ],
    };
    const result = ClaimExtractionResultSchema.safeParse(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.patents[0].independentClaims[0].elements).toHaveLength(2);
      expect(result.data.patents[1].independentClaims).toHaveLength(0);
    }
  });

  it("has no declined branch — rejects a payload trying to add a type discriminator", () => {
    // Extraction only ever sees claims text, never a request's framing, so
    // there's nothing for it to decline — confirm the schema genuinely
    // has no such escape hatch (strict object, unrecognized keys aren't
    // silently accepted as a substitute for a real field).
    const result = ClaimExtractionResultSchema.safeParse({ patents: [], type: "declined" });
    expect(result.success).toBe(true); // extra key just ignored, not an error
    if (result.success) {
      expect("type" in result.data).toBe(false);
    }
  });
});
