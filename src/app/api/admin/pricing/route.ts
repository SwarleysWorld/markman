import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

const UpdatePricingSchema = z.object({
  mode: z.enum(["SINGLE_PATENT", "COMPARISON", "PATENT_VS_PRODUCT"]),
  priceUsdCents: z.number().int().min(0).max(100_000),
  // Only meaningful for COMPARISON — every reference beyond the first
  // adds this amount. Omitted/undefined leaves the existing value alone.
  perAdditionalReferenceUsdCents: z.number().int().min(0).max(100_000).optional(),
});

export async function GET(request: Request) {
  const user = await getSessionUser(request);
  if (!user || user.tier !== "admin") return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  const pricing = await prisma.pricingConfig.findMany();
  return NextResponse.json({ pricing });
}

export async function PATCH(request: Request) {
  const user = await getSessionUser(request);
  if (!user || user.tier !== "admin") return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = UpdatePricingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }

  const updated = await prisma.pricingConfig.upsert({
    where: { mode: parsed.data.mode },
    update: {
      priceUsdCents: parsed.data.priceUsdCents,
      ...(parsed.data.perAdditionalReferenceUsdCents !== undefined && {
        perAdditionalReferenceUsdCents: parsed.data.perAdditionalReferenceUsdCents,
      }),
    },
    create: {
      mode: parsed.data.mode,
      priceUsdCents: parsed.data.priceUsdCents,
      perAdditionalReferenceUsdCents: parsed.data.perAdditionalReferenceUsdCents ?? null,
    },
  });

  return NextResponse.json({ pricing: updated });
}
