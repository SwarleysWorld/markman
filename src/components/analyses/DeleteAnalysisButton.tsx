"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteAnalysisButton({ id }: { id: string }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!confirm("Delete this analysis? This can't be undone.")) return;
    setDeleting(true);
    await fetch(`/api/analyses/${id}`, { method: "DELETE" });
    router.push("/history");
    router.refresh();
  }

  return (
    <button
      onClick={handleDelete}
      disabled={deleting}
      className="text-xs font-medium text-danger-600 hover:underline disabled:opacity-50 dark:text-danger-500"
    >
      {deleting ? "Deleting…" : "Delete this analysis"}
    </button>
  );
}
