import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function resetDb() {
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "Analysis", "CreditLedgerEntry", "Patent", "PricingConfig" RESTART IDENTITY CASCADE`);
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "session", "account", "user", "verification" RESTART IDENTITY CASCADE`);
}

export interface TestUser {
  userId: string;
  cookie: string;
}

let userCounter = 0;
export async function createTestUser(): Promise<TestUser> {
  userCounter += 1;
  const email = `test-user-${userCounter}@example.com`;

  const res = await auth.api.signUpEmail({
    body: { email, password: "TestPassword123!", name: `Test User ${userCounter}` },
    asResponse: true,
  });
  if (!res.ok) {
    throw new Error(`signUpEmail failed with status ${res.status}: ${await res.text()}`);
  }
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) throw new Error("signUpEmail response had no Set-Cookie header");
  const cookie = setCookie.split(";")[0];

  const body = (await res.json()) as { user: { id: string } };
  return { userId: body.user.id, cookie };
}
