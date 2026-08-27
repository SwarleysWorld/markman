import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getStripe, TOPUP_PACKAGES_USD_CENTS } from "@/lib/billing/stripe";

export async function POST(request: Request) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const amountUsdCents = Number(body.amountUsdCents);

  if (!Number.isInteger(amountUsdCents) || amountUsdCents < 500 || amountUsdCents > 500_000) {
    return NextResponse.json(
      { error: "Choose a top-up amount between $5 and $5,000." },
      { status: 400 },
    );
  }

  let stripe;
  try {
    stripe = getStripe();
  } catch {
    return NextResponse.json({ error: "Billing isn't configured yet." }, { status: 503 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: user.id,
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: { name: "Markman analysis credit" },
          unit_amount: amountUsdCents,
        },
        quantity: 1,
      },
    ],
    metadata: { userId: user.id, amountUsdCents: String(amountUsdCents) },
    success_url: `${appUrl}/billing?topup=success`,
    cancel_url: `${appUrl}/billing?topup=cancelled`,
  });

  return NextResponse.json({ url: session.url, suggestedPackages: TOPUP_PACKAGES_USD_CENTS });
}
