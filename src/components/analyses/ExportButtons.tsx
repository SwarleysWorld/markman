"use client";

export function ExportButtons({ id }: { id: string }) {
  return (
    <div className="flex gap-2">
      <a
        href={`/api/analyses/${id}/export?format=pdf`}
        className="rounded-md border border-black/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
      >
        Export PDF
      </a>
      <a
        href={`/api/analyses/${id}/export?format=docx`}
        className="rounded-md border border-black/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
      >
        Export Word
      </a>
    </div>
  );
}
