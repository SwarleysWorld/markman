import "server-only";
import { prisma } from "@/lib/prisma";
import { fetchPatentFromGooglePatents, normalizePatentNumber } from "./fetch";
import { lookupPatentHorizonEnrichment } from "@/lib/enrichment/patentHorizonLookup";
import { Prisma } from "@/generated/prisma/client";
import type { Patent } from "@/generated/prisma/client";

// Fetches (or reuses the cached) Patent Horizon Pharma enrichment for a
// patent, alongside its claims text — one lookup per patent, ever, same
// caching philosophy as the claims text itself. Failure-open by
// construction (lookupPatentHorizonEnrichment never throws), so this
// can't turn a patent fetch into a failure just because Patent Horizon
// is unreachable.
async function withEnrichment(patent: Patent): Promise<Patent> {
  if (patent.phEnrichmentCheckedAt) return patent;

  const enrichment = await lookupPatentHorizonEnrichment(patent.patentNumber);
  return prisma.patent.update({
    where: { id: patent.id },
    data: {
      phEnrichment: (enrichment ?? Prisma.JsonNull) as unknown as Prisma.InputJsonValue,
      phEnrichmentCheckedAt: new Date(),
    },
  });
}

// Caches fetched patent text so re-analyzing the same patent number
// doesn't re-fetch (or re-scrape) it. Returns null when the patent isn't
// found via Google Patents — callers should fall back to asking the user
// to paste the text directly.
export async function getOrFetchPatentByNumber(rawPatentNumber: string): Promise<Patent | null> {
  const patentNumber = normalizePatentNumber(rawPatentNumber);

  const cached = await prisma.patent.findUnique({
    where: { source_patentNumber: { source: "GOOGLE_PATENTS", patentNumber } },
  });
  if (cached) return withEnrichment(cached);

  const fetched = await fetchPatentFromGooglePatents(patentNumber);
  if (!fetched) return null;

  const created = await prisma.patent.create({
    data: {
      source: "GOOGLE_PATENTS",
      patentNumber: fetched.patentNumber,
      title: fetched.title,
      claimsText: fetched.claimsText,
      descriptionText: fetched.descriptionText,
      assignee: fetched.assignee,
      rawMetadata: fetched.rawMetadata as Prisma.InputJsonValue,
    },
  });
  return withEnrichment(created);
}
