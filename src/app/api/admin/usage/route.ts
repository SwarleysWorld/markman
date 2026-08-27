import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const user = await getSessionUser(request);
  if (!user || user.tier !== "admin") return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  const analyses = await prisma.analysis.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { email: true } } },
  });

  const totals = analyses.reduce(
    (acc, a) => {
      acc.apiCostUsdCents += a.apiCostUsdCents ?? 0;
      acc.priceChargedUsdCents += a.priceChargedUsdCents ?? 0;
      return acc;
    },
    { apiCostUsdCents: 0, priceChargedUsdCents: 0 },
  );

  return NextResponse.json({ analyses, totals });
}
