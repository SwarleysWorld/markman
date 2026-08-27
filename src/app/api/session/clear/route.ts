import { NextRequest, NextResponse } from "next/server";

// A Server Component can't delete a cookie mid-render (Next.js only
// allows cookie mutation in a Route Handler or Server Action), so
// requireUser()/requireAdmin() redirect here instead of straight to
// /login whenever the session check fails. Without this, a stale or
// invalidated session cookie (expired, or the row it points to no longer
// exists — e.g. the dev database got reset out from under it) causes an
// infinite loop: proxy.ts's cookie-existence check keeps bouncing the
// visitor away from /login, while the real DB-backed check on every
// protected page keeps bouncing them back — exactly the "page isn't
// redirecting properly" error a stale cookie produces. Deleting the
// cookie here breaks that loop on the very next request.
export async function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get("next") || "/login";
  const response = NextResponse.redirect(new URL(next, request.url));
  response.cookies.delete("better-auth.session_token");
  return response;
}
