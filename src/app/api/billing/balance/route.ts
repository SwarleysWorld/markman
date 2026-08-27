import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getBalanceUsdCents } from "@/lib/billing/credits";

export async function GET(request: Request) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const balanceUsdCents = await getBalanceUsdCents(user.id);
  return NextResponse.json({ balanceUsdCents });
}
