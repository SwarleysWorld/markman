import { z } from "zod";

// Flat + nullable, not a discriminated union: Anthropic structured outputs
// (like other strict-JSON-schema decoders) want a single object shape with
// every property listed, so "optional" sections are modeled as nullable
// rather than absent. `type` is the discriminator the UI branches on —
// "declined" means the request crossed into legal-conclusion territory
// (see systemPrompt.ts) and only declinedReason is populated; "briefing"
// means the rest of the fields carry the technical triage.
export const ClaimLanguageExcerptSchema = z.object({
  patentIdentifier: z.string(),
  excerpt: z.string(),
});

export const PatentSummarySchema = z.object({
  patentIdentifier: z.string(),
  title: z.string().nullable(),
  plainLanguageSummary: z.string(),
});

export const RelatedConceptSchema = z.object({
  concept: z.string(),
  explanation: z.string(),
  claimLanguage: z.array(ClaimLanguageExcerptSchema),
});

export const WorthCloserLookItemSchema = z.object({
  topic: z.string(),
  whyItMightMatter: z.string(),
});

// A plain "was anything found" boolean, not a strength/confidence score —
// deliberately: this field exists so a multi-reference run states its
// findings for every reference (never silently drops one), not to rank or
// score them. See systemPrompt.ts's constraint and the v1.1 plan's
// "Constraint preservation" section.
export const ReferenceCoverageItemSchema = z.object({
  referenceIdentifier: z.string(),
  hasNotableOverlap: z.boolean(),
  note: z.string(),
});

// One matching claim element from a reference — plain text, no
// score/confidence field. Part of elementComparison below.
export const ElementMatchSchema = z.object({
  referenceIdentifier: z.string(),
  elementText: z.string(),
});

// The finer-grained, element-by-element counterpart to relatedConcepts —
// same non-conclusory framing, just anchored to a specific numbered claim
// element (from stage 1's extraction) instead of the claim as a whole.
export const ElementComparisonRowSchema = z.object({
  subjectElementNumber: z.number(),
  subjectElementText: z.string(),
  explanation: z.string(),
  matches: z.array(ElementMatchSchema),
});

export const AnalysisResultSchema = z.object({
  type: z.enum(["briefing", "declined"]),

  // Populated only when type === "declined".
  declinedReason: z.string().nullable(),

  // Populated only when type === "briefing".
  patentSummaries: z.array(PatentSummarySchema).nullable(),
  relatedConcepts: z.array(RelatedConceptSchema).nullable(),
  technicalBackground: z.string().nullable(),
  worthCloserLook: z.array(WorthCloserLookItemSchema).nullable(),
  // Populated only for multi-reference COMPARISON runs (null on
  // SINGLE_PATENT/PATENT_VS_PRODUCT and on older stored rows from before
  // this field existed).
  referenceCoverage: z.array(ReferenceCoverageItemSchema).nullable(),
  // Populated for COMPARISON/PATENT_VS_PRODUCT runs that went through the
  // claim-element extraction pipeline stage (null on SINGLE_PATENT and on
  // older stored rows from before this field existed). Sits alongside
  // relatedConcepts — the narrative synthesis — as the precise,
  // element-by-element table.
  elementComparison: z.array(ElementComparisonRowSchema).nullable(),
});

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

// --- Stage 1: claim-element extraction (its own schema, its own call) ---

export const ClaimElementSchema = z.object({
  elementNumber: z.number(),
  elementText: z.string(),
});

export const ExtractedClaimSchema = z.object({
  claimNumber: z.number(),
  elements: z.array(ClaimElementSchema),
});

export const PatentClaimExtractionSchema = z.object({
  patentIdentifier: z.string(),
  independentClaims: z.array(ExtractedClaimSchema),
});

// No "declined" branch — extraction only ever sees patent claims text
// (never a user's product description or request framing), so there is
// nothing here for the model to decline. The decline decision stays
// entirely in stage 2 (AnalysisResultSchema above), exactly as before
// this pipeline existed.
export const ClaimExtractionResultSchema = z.object({
  patents: z.array(PatentClaimExtractionSchema),
});

export type ClaimExtractionResult = z.infer<typeof ClaimExtractionResultSchema>;
