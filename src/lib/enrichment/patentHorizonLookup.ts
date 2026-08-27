import "server-only";

// Read-only enrichment from Patent Horizon Pharma (a separate product,
// separate database, separate auth) via its internal service-to-service
// endpoint. Deliberately failure-open: any problem here — Patent Horizon
// down, misconfigured env vars, a timeout, a 500 — must be invisible to
// the Markman user, indistinguishable from "this patent just isn't in
// their database" (the common case for non-pharma patents). Never throws.

export interface PatentHorizonExclusivity {
  code: string;
  description: string | null;
  expirationDate: string;
}

export interface PatentHorizonMatch {
  associatedProduct: { type: "drug" | "biologic"; name: string };
  patent: {
    useCode: string | null;
    coversDrugSubstance: boolean;
    coversDrugProduct: boolean;
    nominalExpiryDate: string;
    effectiveExpiryDate: string;
    expiryAdjustmentDays: number | null;
  };
  exclusivities: PatentHorizonExclusivity[];
  // "On file for the associated drug," not "for this patent" — Patent
  // Horizon links these to the drug via a join table, not directly to the
  // patent. Every consumer of this data must preserve that distinction.
  paragraphIVHistory: {
    hasChallenges: boolean;
    challenges: { currentStatus: string | null; submissionDate: string | null; submissionDateType: string }[];
  };
  litigation: {
    hasCases: boolean;
    cases: {
      outcome: string;
      earliestFilingDate: string | null;
      matchConfidence: string;
      dockets: { docketNumber: string; court: string; filingDate: string | null }[];
    }[];
  };
}

export interface PatentHorizonEnrichment {
  patentNumber: string;
  matches: PatentHorizonMatch[];
}

// Markman's numbers come from Google Patents ("US6285999B1"); Patent
// Horizon stores them digits-only, no "US" prefix, no kind code, no
// punctuation ("6285999") — confirmed against its Orange/Purple Book
// ingestion code. Strips a leading US and a trailing kind-code pattern
// (one letter + up to 2 digits, e.g. B1/A1/S1). Design patents and
// anything non-utility won't match anything there — that's correct,
// Patent Horizon only tracks Orange/Purple Book utility patents.
export function toDigitsOnlyPatentNumber(normalized: string): string {
  return normalized
    .toUpperCase()
    .replace(/^US/, "")
    .replace(/[A-Z]\d{0,2}$/, "")
    .replace(/\D/g, "");
}

export async function lookupPatentHorizonEnrichment(patentNumber: string): Promise<PatentHorizonEnrichment | null> {
  const baseUrl = process.env.PATENT_HORIZON_INTERNAL_API_URL;
  const apiKey = process.env.PATENT_HORIZON_INTERNAL_API_KEY;
  if (!baseUrl || !apiKey) return null;

  const digitsOnly = toDigitsOnlyPatentNumber(patentNumber);
  if (!digitsOnly) return null;

  try {
    const response = await fetch(
      `${baseUrl}/api/internal/patent-lookup?patentNumber=${encodeURIComponent(digitsOnly)}`,
      {
        headers: { "x-internal-api-key": apiKey },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) return null;

    const body = (await response.json()) as { data?: PatentHorizonEnrichment };
    if (!body.data) return null;
    return body.data;
  } catch (err) {
    console.error("Patent Horizon enrichment lookup failed (non-fatal, proceeding without it):", err);
    return null;
  }
}
