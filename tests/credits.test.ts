import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { resetDb, createTestUser } from "./helpers";
import {
  getBalanceUsdCents,
  topUp,
  getPriceForMode,
  getComparisonPriceUsdCents,
  debitForAnalysis,
  InsufficientBalanceError,
} from "@/lib/billing/credits";

beforeEach(async () => {
  await resetDb();
});

async function createTestAnalysis(userId: string) {
  return prisma.analysis.create({
    data: {
      userId,
      mode: "SINGLE_PATENT",
      inputSummary: { patents: [{ identifier: "US1234567", title: null }] },
      promptVersion: "test",
      modelId: "test",
    },
  });
}

describe("credits", () => {
  it("a new user has a zero balance", async () => {
    const user = await createTestUser();
    expect(await getBalanceUsdCents(user.userId)).toBe(0);
  });

  it("topUp increases the balance", async () => {
    const user = await createTestUser();
    await topUp({ userId: user.userId, amountUsdCents: 5000, stripePaymentIntentId: "pi_test_1" });
    expect(await getBalanceUsdCents(user.userId)).toBe(5000);
  });

  it("topUp is idempotent on the Stripe payment intent id", async () => {
    const user = await createTestUser();
    await topUp({ userId: user.userId, amountUsdCents: 5000, stripePaymentIntentId: "pi_test_dupe" });
    await topUp({ userId: user.userId, amountUsdCents: 5000, stripePaymentIntentId: "pi_test_dupe" });
    expect(await getBalanceUsdCents(user.userId)).toBe(5000);
  });

  it("getPriceForMode seeds and returns a default price", async () => {
    const price = await getPriceForMode("SINGLE_PATENT");
    expect(price).toBeGreaterThan(0);
    // Second call reads the now-persisted row rather than reseeding.
    const again = await getPriceForMode("SINGLE_PATENT");
    expect(again).toBe(price);
  });

  it("getComparisonPriceUsdCents with 1 reference equals the base COMPARISON price (today's pairwise case)", async () => {
    const base = await getPriceForMode("COMPARISON");
    const withOneRef = await getComparisonPriceUsdCents(1);
    expect(withOneRef).toBe(base);
  });

  it("getComparisonPriceUsdCents adds the per-additional-reference amount for each reference beyond the first", async () => {
    const base = await getPriceForMode("COMPARISON");
    const withFiveRefs = await getComparisonPriceUsdCents(5);
    // 4 references beyond the first, at the default $6.00/each.
    expect(withFiveRefs).toBe(base + 4 * 600);
  });

  it("debitForAnalysis succeeds and reduces the balance when balance is sufficient", async () => {
    const user = await createTestUser();
    const analysis = await createTestAnalysis(user.userId);
    await topUp({ userId: user.userId, amountUsdCents: 2000, stripePaymentIntentId: "pi_test_2" });

    await debitForAnalysis({ userId: user.userId, analysisId: analysis.id, priceUsdCents: 900 });

    expect(await getBalanceUsdCents(user.userId)).toBe(1100);
  });

  it("debitForAnalysis throws InsufficientBalanceError and writes no debit when balance is insufficient", async () => {
    const user = await createTestUser();
    const analysis = await createTestAnalysis(user.userId);

    await expect(
      debitForAnalysis({ userId: user.userId, analysisId: analysis.id, priceUsdCents: 900 }),
    ).rejects.toThrow(InsufficientBalanceError);

    expect(await getBalanceUsdCents(user.userId)).toBe(0);
    const entries = await prisma.creditLedgerEntry.findMany({ where: { userId: user.userId } });
    expect(entries).toHaveLength(0);
  });
});
