import { requireUser } from "@/lib/session";
import { DeleteAccountButton } from "@/components/settings/DeleteAccountButton";

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-lg font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">{user.email}</p>
      </div>

      <div className="rounded-md border border-danger-500/30 p-4">
        <p className="font-medium text-danger-600 dark:text-danger-500">Delete account</p>
        <p className="mt-1 text-sm text-black/70 dark:text-white/70">
          Permanently deletes your account, every analysis you&apos;ve run, and your billing ledger. This
          can&apos;t be undone.
        </p>
        <div className="mt-3">
          <DeleteAccountButton />
        </div>
      </div>
    </div>
  );
}
