import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getPriceForMode, getComparisonPriceUsdCents } from "@/lib/billing/credits";

// Lets the analyze form show the price before submitting — including the
// live per-reference total and its base/increment breakdown for
// COMPARISON — without duplicating the pricing logic in client JS.
export async function GET(request: Request) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const url = new URL(request.url);
  const referenceCount = Math.max(1, Number(url.searchParams.get("referenceCount") ?? "1") || 1);

  const [singlePatent, comparisonTotal, comparisonConfig, patentVsProduct] = await Promise.all([
    getPriceForMode("SINGLE_PATENT"),
    getComparisonPriceUsdCents(referenceCount),
    prisma.pricingConfig.findUnique({ where: { mode: "COMPARISON" } }),
    getPriceForMode("PATENT_VS_PRODUCT"),
  ]);

  return NextResponse.json({
    SINGLE_PATENT: singlePatent,
    COMPARISON: comparisonTotal,
    COMPARISON_BASE: comparisonConfig?.priceUsdCents ?? null,
    COMPARISON_PER_ADDITIONAL: comparisonConfig?.perAdditionalReferenceUsdCents ?? null,
    PATENT_VS_PRODUCT: patentVsProduct,
  });
}
