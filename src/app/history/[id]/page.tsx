import { notFound } from "next/navigation";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { BriefingView } from "@/components/analyses/BriefingView";
import { DeleteAnalysisButton } from "@/components/analyses/DeleteAnalysisButton";
import { ExportButtons } from "@/components/analyses/ExportButtons";
import type { AnalysisResult } from "@/lib/ai/schema";
import type { PatentHorizonEnrichment } from "@/lib/enrichment/patentHorizonLookup";

export default async function HistoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const analysis = await prisma.analysis.findUnique({ where: { id } });
  if (!analysis || analysis.userId !== user.id) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 sm:px-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-semibold">Analysis</h1>
          <p className="mt-1 text-xs text-black/50 dark:text-white/50">
            {analysis.createdAt.toLocaleString()} · {analysis.status}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {analysis.result && <ExportButtons id={analysis.id} />}
          <DeleteAnalysisButton id={analysis.id} />
        </div>
      </div>

      {analysis.status === "FAILED" && (
        <p className="text-sm text-danger-600 dark:text-danger-500">{analysis.errorMessage}</p>
      )}

      {analysis.result && (
        <BriefingView
          result={analysis.result as AnalysisResult}
          regulatoryEnrichment={analysis.regulatoryEnrichment as Record<string, PatentHorizonEnrichment> | null}
        />
      )}
    </div>
  );
}
