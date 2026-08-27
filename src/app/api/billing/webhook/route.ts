import { NextResponse } from "next/server";
import { getStripe } from "@/lib/billing/stripe";
import { topUp } from "@/lib/billing/credits";

// Idempotent on Stripe's event/payment-intent id (see topUp's upsert), so
// Stripe's automatic webhook retries can't double-credit a balance.
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook not configured." }, { status: 400 });
  }

  const payload = await request.text();

  let event;
  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (err) {
    return NextResponse.json({ error: `Signature verification failed: ${err}` }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const userId = session.metadata?.userId ?? session.client_reference_id;
    const amountUsdCents = session.amount_total;
    const paymentIntentId =
      typeof session.payment_intent === "string" ? session.payment_intent : session.id;

    if (userId && amountUsdCents) {
      await topUp({ userId, amountUsdCents, stripePaymentIntentId: paymentIntentId });
    }
  }

  return NextResponse.json({ received: true });
}
