import Link from "next/link";
import { requireUser } from "@/lib/session";
import { getBalanceUsdCents } from "@/lib/billing/credits";

function formatUsd(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default async function HomePage() {
  const user = await requireUser();
  const balanceUsdCents = await getBalanceUsdCents(user.id);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-xl font-semibold">Welcome back, {user.name}.</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Markman turns patent claims into plain-language technical briefings — never a legal opinion.
        </p>
      </div>

      <div className="flex items-center justify-between rounded-md border border-black/10 p-4 dark:border-white/10">
        <div>
          <p className="text-xs text-black/50 uppercase dark:text-white/50">Balance</p>
          <p className="text-2xl font-semibold">{formatUsd(balanceUsdCents)}</p>
        </div>
        <Link
          href="/billing"
          className="rounded-md border border-black/15 px-3 py-1.5 text-sm font-medium hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
        >
          Add funds
        </Link>
      </div>

      <div className="flex gap-3">
        <Link
          href="/analyze"
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          New analysis
        </Link>
        <Link
          href="/history"
          className="rounded-md border border-black/15 px-4 py-2 text-sm font-medium hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
        >
          View history
        </Link>
      </div>
    </div>
  );
}
