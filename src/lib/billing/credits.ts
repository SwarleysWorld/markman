import "server-only";
import { prisma } from "@/lib/prisma";
import type { AnalysisMode, PricingConfig } from "@/generated/prisma/client";

// Default per-mode prices, used only to seed PricingConfig the first time
// a mode is priced — after that, the database row (editable from
// /admin/usage) is the source of truth so pricing can be tuned without a
// redeploy. COMPARISON's price covers subject+1 reference (today's
// pairwise case, unchanged); perAdditionalReferenceUsdCents is only
// meaningful for COMPARISON — every reference beyond the first adds it.
const DEFAULT_PRICE_USD_CENTS: Record<AnalysisMode, number> = {
  SINGLE_PATENT: 900,
  COMPARISON: 1900,
  PATENT_VS_PRODUCT: 1900,
};
const DEFAULT_PER_ADDITIONAL_REFERENCE_USD_CENTS = 600;

// upsert (not findUnique-then-create) so two concurrent callers seeding
// the same never-before-priced mode can't race each other into a unique
// constraint violation — Postgres resolves it atomically as an
// insert-or-no-op via ON CONFLICT. This became reachable in practice once
// the analyze form started fetching live pricing client-side (React 19
// Strict Mode can double-fire the effect in dev).
async function getPricingConfig(mode: AnalysisMode): Promise<PricingConfig> {
  const existing = await prisma.pricingConfig.findUnique({ where: { mode } });
  if (existing) return existing;

  return prisma.pricingConfig.upsert({
    where: { mode },
    update: {},
    create: {
      mode,
      priceUsdCents: DEFAULT_PRICE_USD_CENTS[mode],
      perAdditionalReferenceUsdCents:
        mode === "COMPARISON" ? DEFAULT_PER_ADDITIONAL_REFERENCE_USD_CENTS : null,
    },
  });
}

export async function getPriceForMode(mode: AnalysisMode): Promise<number> {
  const config = await getPricingConfig(mode);
  return config.priceUsdCents;
}

// referenceCount is the number of references beyond the subject (1 for
// today's pairwise comparison). Exported separately from getPriceForMode
// so SINGLE_PATENT/PATENT_VS_PRODUCT callers don't need to think about
// reference counts at all.
export async function getComparisonPriceUsdCents(referenceCount: number): Promise<number> {
  const config = await getPricingConfig("COMPARISON");
  const perAdditional = config.perAdditionalReferenceUsdCents ?? DEFAULT_PER_ADDITIONAL_REFERENCE_USD_CENTS;
  return config.priceUsdCents + Math.max(0, referenceCount - 1) * perAdditional;
}

export async function getBalanceUsdCents(userId: string): Promise<number> {
  const result = await prisma.creditLedgerEntry.aggregate({
    where: { userId },
    _sum: { amountUsdCents: true },
  });
  return result._sum.amountUsdCents ?? 0;
}

export async function topUp(params: {
  userId: string;
  amountUsdCents: number;
  stripePaymentIntentId: string;
}): Promise<void> {
  await prisma.creditLedgerEntry.upsert({
    where: { stripePaymentIntentId: params.stripePaymentIntentId },
    update: {},
    create: {
      userId: params.userId,
      type: "TOPUP",
      amountUsdCents: params.amountUsdCents,
      stripePaymentIntentId: params.stripePaymentIntentId,
    },
  });
}

export class InsufficientBalanceError extends Error {
  constructor(public readonly balanceUsdCents: number, public readonly priceUsdCents: number) {
    super("Insufficient balance for this analysis.");
  }
}

// Atomically checks balance and writes the debit in one transaction so two
// concurrent requests can't both pass a balance check that only one of
// them should actually clear.
export async function debitForAnalysis(params: {
  userId: string;
  analysisId: string;
  priceUsdCents: number;
}): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const result = await tx.creditLedgerEntry.aggregate({
      where: { userId: params.userId },
      _sum: { amountUsdCents: true },
    });
    const balance = result._sum.amountUsdCents ?? 0;
    if (balance < params.priceUsdCents) {
      throw new InsufficientBalanceError(balance, params.priceUsdCents);
    }
    await tx.creditLedgerEntry.create({
      data: {
        userId: params.userId,
        type: "DEBIT",
        amountUsdCents: -params.priceUsdCents,
        analysisId: params.analysisId,
      },
    });
  });
}
