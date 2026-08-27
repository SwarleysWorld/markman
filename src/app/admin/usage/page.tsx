import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PricingEditor } from "@/components/admin/PricingEditor";

function formatUsd(cents: number | null): string {
  if (cents === null) return "—";
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function marginPct(costCents: number | null, priceCents: number | null): string {
  if (!priceCents) return "—";
  const cost = costCents ?? 0;
  return `${(((priceCents - cost) / priceCents) * 100).toFixed(0)}%`;
}

export default async function AdminUsagePage() {
  await requireAdmin();

  const [analyses, pricing] = await Promise.all([
    prisma.analysis.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { user: { select: { email: true } } },
    }),
    prisma.pricingConfig.findMany(),
  ]);

  const totals = analyses.reduce(
    (acc, a) => {
      acc.cost += a.apiCostUsdCents ?? 0;
      acc.price += a.priceChargedUsdCents ?? 0;
      return acc;
    },
    { cost: 0, price: 0 },
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-lg font-semibold">Usage &amp; margin</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Internal only. API cost vs. price charged, per run — this is where pricing gets tuned.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-md border border-black/10 p-4 dark:border-white/10">
          <p className="text-xs text-black/50 uppercase dark:text-white/50">Total API cost</p>
          <p className="text-xl font-semibold">{formatUsd(totals.cost)}</p>
        </div>
        <div className="rounded-md border border-black/10 p-4 dark:border-white/10">
          <p className="text-xs text-black/50 uppercase dark:text-white/50">Total charged</p>
          <p className="text-xl font-semibold">{formatUsd(totals.price)}</p>
        </div>
        <div className="rounded-md border border-black/10 p-4 dark:border-white/10">
          <p className="text-xs text-black/50 uppercase dark:text-white/50">Overall margin</p>
          <p className="text-xl font-semibold">{marginPct(totals.cost, totals.price)}</p>
        </div>
      </div>

      <PricingEditor pricing={pricing} />

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 text-xs text-black/50 uppercase dark:border-white/10 dark:text-white/50">
              <th className="py-2 pr-4">User</th>
              <th className="py-2 pr-4">Mode</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">API cost</th>
              <th className="py-2 pr-4">Charged</th>
              <th className="py-2 pr-4">Margin</th>
              <th className="py-2 pr-4">Date</th>
            </tr>
          </thead>
          <tbody>
            {analyses.map((a) => (
              <tr key={a.id} className="border-b border-black/5 dark:border-white/5">
                <td className="py-2 pr-4">{a.user.email}</td>
                <td className="py-2 pr-4">{a.mode}</td>
                <td className="py-2 pr-4">{a.status}</td>
                <td className="py-2 pr-4">{formatUsd(a.apiCostUsdCents)}</td>
                <td className="py-2 pr-4">{formatUsd(a.priceChargedUsdCents)}</td>
                <td className="py-2 pr-4">{marginPct(a.apiCostUsdCents, a.priceChargedUsdCents)}</td>
                <td className="py-2 pr-4 text-black/50 dark:text-white/50">{a.createdAt.toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
