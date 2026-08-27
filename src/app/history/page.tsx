import Link from "next/link";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { summarizeInputSummary } from "@/lib/analyses/summarizeInputSummary";

const MODE_LABELS: Record<string, string> = {
  SINGLE_PATENT: "Single patent",
  COMPARISON: "Comparison",
  PATENT_VS_PRODUCT: "Patent vs. product",
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  COMPLETE: "Complete",
  FAILED: "Failed",
  DECLINED: "Declined",
};

export default async function HistoryPage() {
  const user = await requireUser();
  const analyses = await prisma.analysis.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 sm:px-6">
      <h1 className="text-lg font-semibold">History</h1>

      {analyses.length === 0 ? (
        <p className="text-sm text-black/60 dark:text-white/60">
          No analyses yet. <Link href="/analyze" className="underline">Run your first one.</Link>
        </p>
      ) : (
        <div className="flex flex-col divide-y divide-black/10 dark:divide-white/10">
          {analyses.map((a) => (
            <Link
              key={a.id}
              href={`/history/${a.id}`}
              className="flex items-center justify-between gap-4 py-3 text-sm hover:bg-black/5 dark:hover:bg-white/5"
            >
              <div className="flex flex-col">
                <span className="font-medium">{MODE_LABELS[a.mode] ?? a.mode}</span>
                <span className="font-mono text-xs text-black/50 dark:text-white/50">
                  {summarizeInputSummary(a.inputSummary)}
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs text-black/50 dark:text-white/50">
                <span>{STATUS_LABELS[a.status] ?? a.status}</span>
                <span>{a.createdAt.toLocaleDateString()}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
