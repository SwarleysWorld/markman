import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export type AccessTier = "user" | "admin";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  tier: AccessTier;
}

function toAccessTier(role: string | null | undefined): AccessTier {
  return role === "admin" ? "admin" : "user";
}

function toAuthenticatedUser(user: {
  id: string;
  name: string;
  email: string;
  role?: string | null;
}): AuthenticatedUser {
  return { id: user.id, name: user.name, email: user.email, tier: toAccessTier(user.role) };
}

// For Server Components/Server Actions. Wrapped in cache() so multiple
// checks within one render share a single session lookup.
export const getCurrentUser = cache(async (): Promise<AuthenticatedUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return toAuthenticatedUser(session.user as { id: string; name: string; email: string; role?: string | null });
});

// For Route Handlers, which already receive the request explicitly.
export async function getSessionUser(request: Request): Promise<AuthenticatedUser | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return null;
  return toAuthenticatedUser(session.user as { id: string; name: string; email: string; role?: string | null });
}

export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  // Route through /api/session/clear rather than straight to "/login" —
  // see that route's comment for why. A Server Component can't delete
  // the stale cookie itself, so this is what actually breaks the loop.
  if (!user) redirect("/api/session/clear?next=/login");
  return user;
}

export async function requireAdmin(): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (user.tier !== "admin") redirect("/");
  return user;
}
