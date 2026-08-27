"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function DeleteAccountButton() {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!confirm("Delete your account and all data? This can't be undone.")) return;
    setDeleting(true);
    setError(null);
    const { error: deleteError } = await authClient.deleteUser();
    if (deleteError) {
      setError(deleteError.message ?? "Couldn't delete your account.");
      setDeleting(false);
      return;
    }
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleDelete}
        disabled={deleting}
        className="rounded-md border border-danger-500/40 px-3 py-1.5 text-sm font-medium text-danger-600 hover:bg-danger-500/10 disabled:opacity-50 dark:text-danger-500"
      >
        {deleting ? "Deleting…" : "Delete my account"}
      </button>
      {error && <p className="text-sm text-danger-600 dark:text-danger-500">{error}</p>}
    </div>
  );
}
