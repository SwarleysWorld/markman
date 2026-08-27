import { requireUser } from "@/lib/session";
import { getBalanceUsdCents } from "@/lib/billing/credits";
import { TopUpForm } from "@/components/billing/TopUpForm";

function formatUsd(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default async function BillingPage() {
  const user = await requireUser();
  const balanceUsdCents = await getBalanceUsdCents(user.id);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-lg font-semibold">Billing</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Prepaid balance, no subscription — add funds when you need them, and each analysis run deducts its cost
          immediately. Nothing is charged automatically.
        </p>
      </div>

      <div className="rounded-md border border-black/10 p-4 dark:border-white/10">
        <p className="text-xs text-black/50 uppercase dark:text-white/50">Current balance</p>
        <p className="text-2xl font-semibold">{formatUsd(balanceUsdCents)}</p>
      </div>

      <TopUpForm />
    </div>
  );
}
