import type { AnalysisResult } from "@/lib/ai/schema";
import type { PatentHorizonEnrichment } from "@/lib/enrichment/patentHorizonLookup";
import type { Analysis } from "@/generated/prisma/client";

// The disclaimer that has to travel with the analysis wherever it goes —
// on-screen (BriefingView's DisclaimerBanner) and in every exported file.
// Keep this in sync with that component's copy; it exists in two places
// (React text vs. document-library text) because DOCX/PDF generation
// can't reuse a JSX component, not because the wording is allowed to
// drift.
export const EXPORT_DISCLAIMER =
  "Technical triage only — this is not legal advice and never states an infringement or validity conclusion. " +
  "Use it to get oriented; the legal judgment is yours.";

export interface ExportRow {
  referenceLabel: string;
  claimLanguage: string;
  explanation: string;
}

export interface ExportData {
  title: string;
  generatedAt: string;
  disclaimer: string;
  declinedReason: string | null;
  regulatoryEnrichment: Record<string, PatentHorizonEnrichment> | null;
  patentSummaries: { identifier: string; title: string | null; summary: string }[];
  referenceCoverage: { referenceIdentifier: string; hasNotableOverlap: boolean; note: string }[] | null;
  rows: ExportRow[];
  technicalBackground: string | null;
  worthCloserLook: { topic: string; whyItMightMatter: string }[];
}

const MODE_TITLES: Record<string, string> = {
  SINGLE_PATENT: "Patent explanation",
  COMPARISON: "Patent comparison",
  PATENT_VS_PRODUCT: "Patent vs. product comparison",
};

function subjectLabel(inputSummary: unknown): string {
  if (inputSummary && typeof inputSummary === "object") {
    const s = inputSummary as Record<string, unknown>;
    if (s.subject && typeof s.subject === "object") {
      return (s.subject as { identifier: string }).identifier;
    }
    if (Array.isArray(s.patents) && s.patents[0]) {
      return (s.patents[0] as { identifier: string }).identifier;
    }
  }
  return "Markman analysis";
}

// Prefers the finer-grained elementComparison table when present (the
// v1.2 claim-element pipeline output) — one row per matched reference per
// element — and falls back to the coarser relatedConcepts flattening
// otherwise, so older stored rows (and SINGLE_PATENT, which never
// populates elementComparison) still export correctly.
function toRows(result: AnalysisResult): ExportRow[] {
  if (result.elementComparison && result.elementComparison.length > 0) {
    return result.elementComparison.flatMap((row) =>
      row.matches.length > 0
        ? row.matches.map((m) => ({
            referenceLabel: m.referenceIdentifier,
            claimLanguage: `[${row.subjectElementNumber}] ${row.subjectElementText}`,
            explanation: `Matched: ${m.elementText}\n\n${row.explanation}`,
          }))
        : [
            {
              referenceLabel: "—",
              claimLanguage: `[${row.subjectElementNumber}] ${row.subjectElementText}`,
              explanation: row.explanation,
            },
          ],
    );
  }

  return (result.relatedConcepts ?? []).flatMap((concept) =>
    concept.claimLanguage.map((cl) => ({
      referenceLabel: cl.patentIdentifier,
      claimLanguage: cl.excerpt,
      explanation: `${concept.concept}: ${concept.explanation}`,
    })),
  );
}

// Pure function of already-stored data — no Claude call, no DB access.
// Both the DOCX and PDF renderers consume this same shape so the exported
// file and the on-screen BriefingView are guaranteed to say the same
// thing: export changes presentation, never substance.
export function analysisToExportRows(analysis: Analysis): ExportData {
  const result = analysis.result as AnalysisResult | null;
  const label = subjectLabel(analysis.inputSummary);
  const title = `${MODE_TITLES[analysis.mode] ?? "Markman analysis"} — ${label}`;
  const regulatoryEnrichment = analysis.regulatoryEnrichment as Record<string, PatentHorizonEnrichment> | null;

  if (!result || result.type === "declined") {
    return {
      title,
      generatedAt: analysis.createdAt.toISOString(),
      disclaimer: EXPORT_DISCLAIMER,
      declinedReason: result?.declinedReason ?? "This analysis did not complete.",
      regulatoryEnrichment,
      patentSummaries: [],
      referenceCoverage: null,
      rows: [],
      technicalBackground: null,
      worthCloserLook: [],
    };
  }

  return {
    title,
    generatedAt: analysis.createdAt.toISOString(),
    disclaimer: EXPORT_DISCLAIMER,
    declinedReason: null,
    regulatoryEnrichment,
    patentSummaries: (result.patentSummaries ?? []).map((p) => ({
      identifier: p.patentIdentifier,
      title: p.title,
      summary: p.plainLanguageSummary,
    })),
    referenceCoverage: result.referenceCoverage,
    rows: toRows(result),
    technicalBackground: result.technicalBackground,
    worthCloserLook: result.worthCloserLook ?? [],
  };
}
