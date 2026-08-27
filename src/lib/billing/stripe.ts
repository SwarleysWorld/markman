import "server-only";
import Stripe from "stripe";

const globalForStripe = globalThis as unknown as { stripe: Stripe | undefined };

// Lazily constructed — importing this module must never throw just
// because STRIPE_SECRET_KEY isn't set yet (route modules get imported at
// build time for page-data collection, long before any request that
// would actually need Stripe arrives). The routes that call getStripe()
// are the ones responsible for surfacing "billing isn't configured" as a
// normal error response.
export function getStripe(): Stripe {
  if (globalForStripe.stripe) return globalForStripe.stripe;

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not set — top-ups are unavailable until it's configured.");
  }
  const client = new Stripe(key);
  if (process.env.NODE_ENV !== "production") globalForStripe.stripe = client;
  return client;
}

// Fixed top-up packages shown in the UI, in USD cents. A custom amount is
// also accepted (see the checkout route) for a litigator who wants an
// odd amount to cover a specific number of runs.
export const TOPUP_PACKAGES_USD_CENTS = [5000, 10000, 25000];
