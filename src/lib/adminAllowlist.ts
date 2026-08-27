// Emails granted the elevated "admin" role at signup — the only accounts
// that can see /admin/usage (API cost vs. price-charged margin per run).
// Everyone else lands as a plain "user". Kept as its own tiny module so it
// can be unit-tested without pulling in the full better-auth config.
export function parseAdminAllowlist(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string, allowlist: string[]): boolean {
  return allowlist.includes(email.trim().toLowerCase());
}
