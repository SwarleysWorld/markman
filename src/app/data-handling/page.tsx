export default function DataHandlingPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-10 text-sm leading-relaxed sm:px-6">
      <div className="rounded-md border border-caution-500/30 bg-caution-500/10 px-4 py-3 text-caution-600 dark:text-caution-500">
        Draft — internal review only. This page describes what the system currently does, technically. It has not
        been reviewed or approved as the product&apos;s official policy, and has not had legal review.
      </div>

      <h1 className="text-lg font-semibold">Data handling (draft)</h1>

      <div className="flex flex-col gap-4 text-black/80 dark:text-white/80">
        <p>
          Patent numbers, generated briefings, and account/billing records are retained so you can revisit past
          analyses.
        </p>
        <p>
          Raw pasted patent text and any accused-product description you enter are the most sensitive inputs this
          product handles — they are stored to support revisiting an analysis, never written to application logs,
          and never used to train or fine-tune any model.
        </p>
        <p>
          You can delete an individual analysis, or your entire account and all associated data, at any time. Final
          retention windows, deletion timelines, and the product&apos;s public terms are still being finalized.
        </p>
      </div>
    </div>
  );
}
