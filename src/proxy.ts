import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Next.js 16 renamed "middleware" to "proxy" (same mechanism). This is
// deliberately only an optimistic, cookie-existence check — the real
// security boundary is the database-backed getSession() call in
// requireUser()/requireAdmin() (src/lib/session.ts), used by every
// protected page and API route.
const AUTH_ONLY_PATHS = ["/login", "/signup"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(getSessionCookie(request));
  const isAuthOnlyPath = AUTH_ONLY_PATHS.includes(pathname);

  if (!hasSession && !isAuthOnlyPath) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (hasSession && isAuthOnlyPath) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
