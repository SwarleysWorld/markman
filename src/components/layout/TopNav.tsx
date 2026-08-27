import Link from "next/link";
import type { AuthenticatedUser } from "@/lib/session";
import { SignOutButton } from "@/components/auth/SignOutButton";

export function TopNav({ user }: { user: AuthenticatedUser | null }) {
  return (
    <header className="border-b border-black/10 dark:border-white/10">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="text-base font-semibold tracking-tight">
          Markman
        </Link>
        {user && (
          <nav className="flex items-center gap-5 text-sm">
            <Link href="/analyze" className="hover:underline">
              New analysis
            </Link>
            <Link href="/history" className="hover:underline">
              History
            </Link>
            <Link href="/billing" className="hover:underline">
              Billing
            </Link>
            {user.tier === "admin" && (
              <Link href="/admin/usage" className="hover:underline">
                Admin
              </Link>
            )}
            <Link href="/settings" className="hover:underline">
              Settings
            </Link>
            <span className="text-black/50 dark:text-white/50">{user.email}</span>
            <SignOutButton />
          </nav>
        )}
      </div>
    </header>
  );
}
