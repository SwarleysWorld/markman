"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();

  return (
    <button
      onClick={async () => {
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
      className="text-black/50 hover:text-black hover:underline dark:text-white/50 dark:hover:text-white"
    >
      Sign out
    </button>
  );
}
