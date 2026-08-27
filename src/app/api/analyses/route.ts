import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { CreateAnalysisRequestSchema } from "@/lib/analyses/requestSchema";
import { createAnalysis, PatentNotFoundError } from "@/lib/analyses/createAnalysis";
import { InsufficientBalanceError } from "@/lib/billing/credits";

export async function GET(request: Request) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const analyses = await prisma.analysis.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ analyses });
}

export async function POST(request: Request) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = CreateAnalysisRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }

  try {
    const analysis = await createAnalysis(user.id, parsed.data);
    return NextResponse.json({ analysis });
  } catch (err) {
    if (err instanceof InsufficientBalanceError) {
      return NextResponse.json(
        {
          error: "Not enough balance for this analysis. Add funds and try again.",
          balanceUsdCents: err.balanceUsdCents,
          priceUsdCents: err.priceUsdCents,
        },
        { status: 402 },
      );
    }
    if (err instanceof PatentNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    console.error("Analysis failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "The analysis failed to complete. Please try again." }, { status: 502 });
  }
}
