import { requireUser } from "@/lib/session";
import { AnalyzeForm } from "@/components/analyses/AnalyzeForm";

export default async function AnalyzePage() {
  await requireUser();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-lg font-semibold">New analysis</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Technical triage only. Markman explains what patents cover and where the underlying technical concepts
          overlap — it never gives an infringement or validity opinion.
        </p>
      </div>
      <AnalyzeForm />
    </div>
  );
}
