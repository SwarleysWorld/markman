import "server-only";
import { prisma } from "@/lib/prisma";
import { getOrFetchPatentByNumber } from "@/lib/patents/getOrFetchPatent";
import { lookupPatentHorizonEnrichment, type PatentHorizonEnrichment } from "@/lib/enrichment/patentHorizonLookup";
import {
  getPriceForMode,
  getComparisonPriceUsdCents,
  getBalanceUsdCents,
  debitForAnalysis,
  InsufficientBalanceError,
} from "@/lib/billing/credits";
import { runAnalysis } from "@/lib/ai/client";
import { runClaimExtraction } from "@/lib/ai/claimExtraction";
import { computeApiCostUsdCents } from "@/lib/ai/pricing";
import { buildSinglePatentUserMessage } from "@/lib/ai/templates/singlePatent";
import { buildComparisonUserMessage } from "@/lib/ai/templates/comparison";
import { buildPatentVsProductUserMessage } from "@/lib/ai/templates/patentVsProduct";
import type { PatentInput, ExtractedPatentClaims } from "@/lib/ai/templates/shared";
import type { CreateAnalysisRequest, PatentEntrySchema } from "./requestSchema";
import type { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import type { Analysis } from "@/generated/prisma/client";

export class PatentNotFoundError extends Error {
  constructor(public readonly patentNumber: string) {
    super(
      `Couldn't fetch "${patentNumber}" from Google Patents. Double-check the number, or paste the claims text directly.`,
    );
  }
}

type PatentEntry = z.infer<typeof PatentEntrySchema>;

interface ResolvedPatent {
  input: PatentInput;
  enrichment: PatentHorizonEnrichment | null;
}

async function resolvePatentEntry(entry: PatentEntry): Promise<ResolvedPatent> {
  if (entry.patentNumber) {
    const fetched = await getOrFetchPatentByNumber(entry.patentNumber);
    if (fetched) {
      return {
        input: {
          identifier: fetched.patentNumber,
          title: fetched.title,
          claimsText: fetched.claimsText,
          descriptionText: fetched.descriptionText,
        },
        enrichment: (fetched.phEnrichment as PatentHorizonEnrichment | null) ?? null,
      };
    }
    if (!entry.pastedClaimsText) {
      throw new PatentNotFoundError(entry.patentNumber);
    }
    // Google Patents fetch failed but a real number was still given and
    // pasted text is covering the claims — still worth checking Patent
    // Horizon directly (uncached, since there's no claims-text cache row
    // to hang it on here).
    const enrichment = await lookupPatentHorizonEnrichment(entry.patentNumber);
    return {
      input: {
        identifier: entry.patentNumber,
        title: entry.pastedTitle ?? null,
        claimsText: entry.pastedClaimsText,
        descriptionText: entry.pastedDescriptionText ?? null,
      },
      enrichment,
    };
  }

  return {
    input: {
      identifier: entry.pastedTitle ?? "Pasted patent",
      title: entry.pastedTitle ?? null,
      claimsText: entry.pastedClaimsText!,
      descriptionText: entry.pastedDescriptionText ?? null,
    },
    enrichment: null,
  };
}

function summaryOf(p: PatentInput) {
  return { identifier: p.identifier, title: p.title };
}

// Only patents with at least one match are worth persisting/showing —
// keeps the common case (nothing found) truly represented as `null`
// rather than an object full of empty arrays.
function buildRegulatoryEnrichmentMap(resolved: ResolvedPatent[]): Record<string, PatentHorizonEnrichment> | null {
  const map: Record<string, PatentHorizonEnrichment> = {};
  for (const r of resolved) {
    if (r.enrichment && r.enrichment.matches.length > 0) {
      map[r.input.identifier] = r.enrichment;
    }
  }
  return Object.keys(map).length > 0 ? map : null;
}

function toExtractedPatentClaims(result: { patents: ExtractedPatentClaims[] }): ExtractedPatentClaims[] {
  return result.patents;
}

// The single orchestration path for turning a validated request into a
// billed, persisted Analysis row. Used by the API route and exercised
// directly in tests so the balance/charge logic doesn't require mocking
// HTTP.
export async function createAnalysis(userId: string, request: CreateAnalysisRequest): Promise<Analysis> {
  // Resolve inputs (patent text + any Patent Horizon enrichment) per mode.
  // COMPARISON is subject + N references (N=1 reproduces v1's pairwise
  // case exactly); the other two modes are unchanged in shape.
  let resolved: ResolvedPatent[];
  let priceUsdCents: number;
  let inputSummary: Record<string, unknown>;
  let buildUserMessage: (extraction: ExtractedPatentClaims[]) => string;

  if (request.mode === "SINGLE_PATENT") {
    resolved = [await resolvePatentEntry(request.patents[0])];
    priceUsdCents = await getPriceForMode(request.mode);
    inputSummary = { patents: resolved.map((r) => summaryOf(r.input)) };
    buildUserMessage = (extraction) => buildSinglePatentUserMessage(resolved[0].input, extraction);
  } else if (request.mode === "COMPARISON") {
    const [subjectResolved, referencesResolved] = await Promise.all([
      resolvePatentEntry(request.subject),
      Promise.all(request.references.map(resolvePatentEntry)),
    ]);
    resolved = [subjectResolved, ...referencesResolved];
    priceUsdCents = await getComparisonPriceUsdCents(referencesResolved.length);
    inputSummary = {
      subject: summaryOf(subjectResolved.input),
      references: referencesResolved.map((r) => summaryOf(r.input)),
    };
    buildUserMessage = (extraction) =>
      buildComparisonUserMessage(
        subjectResolved.input,
        referencesResolved.map((r) => r.input),
        extraction,
      );
  } else {
    resolved = [await resolvePatentEntry(request.patents[0])];
    priceUsdCents = await getPriceForMode(request.mode);
    inputSummary = {
      patents: resolved.map((r) => summaryOf(r.input)),
      accusedProductDescription: request.accusedProductDescription,
    };
    buildUserMessage = (extraction) =>
      buildPatentVsProductUserMessage(resolved[0].input, request.accusedProductDescription, extraction);
  }

  const patents = resolved.map((r) => r.input);
  const regulatoryEnrichment = buildRegulatoryEnrichmentMap(resolved);

  // Cheap pre-flight check so we don't spend two API calls (extraction +
  // comparison) the user can't be charged for. The atomic check-and-debit
  // after a successful run (below) is still the real correctness boundary
  // under concurrency.
  const balanceUsdCents = await getBalanceUsdCents(userId);
  if (balanceUsdCents < priceUsdCents) {
    throw new InsufficientBalanceError(balanceUsdCents, priceUsdCents);
  }

  const analysis = await prisma.analysis.create({
    data: {
      userId,
      mode: request.mode,
      status: "PENDING",
      inputSummary: inputSummary as Prisma.InputJsonValue,
      regulatoryEnrichment: (regulatoryEnrichment ?? Prisma.JsonNull) as unknown as Prisma.InputJsonValue,
      promptVersion: "pending",
      modelId: "pending",
      priceChargedUsdCents: priceUsdCents,
    },
  });

  try {
    // Stage 1: claim-element extraction — its own call, its own persisted
    // output (claimElementBreakdown), so it's independently inspectable
    // rather than hidden inside stage 2's reasoning. Every mode runs it;
    // only COMPARISON/PATENT_VS_PRODUCT actually surface elementComparison
    // in the final result (see the templates).
    const extractionRun = await runClaimExtraction(patents);
    const extraction = toExtractedPatentClaims(extractionRun.result);

    // Stage 2: the real analysis, grounded in stage 1's element breakdown.
    const analysisRun = await runAnalysis(buildUserMessage(extraction), patents.length);

    const inputTokens = extractionRun.inputTokens + analysisRun.inputTokens;
    const outputTokens = extractionRun.outputTokens + analysisRun.outputTokens;
    const apiCostUsdCents = computeApiCostUsdCents(inputTokens, outputTokens);

    const updated = await prisma.analysis.update({
      where: { id: analysis.id },
      data: {
        status: analysisRun.result.type === "declined" ? "DECLINED" : "COMPLETE",
        result: analysisRun.result,
        claimElementBreakdown: extractionRun.result as unknown as Prisma.InputJsonValue,
        modelId: analysisRun.modelId,
        promptVersion: analysisRun.promptVersion,
        inputTokens,
        outputTokens,
        apiCostUsdCents,
      },
    });

    // Both a completed briefing and a structural decline are billed —
    // Claude did the work either way (see plan section 6). A thrown error
    // below (the request never got a usable response) is not.
    await debitForAnalysis({ userId, analysisId: analysis.id, priceUsdCents });

    return updated;
  } catch (err) {
    const errorMessage = err instanceof InsufficientBalanceError ? err.message : "The analysis failed to complete.";
    await prisma.analysis.update({
      where: { id: analysis.id },
      data: { status: "FAILED", errorMessage },
    });
    throw err;
  }
}
