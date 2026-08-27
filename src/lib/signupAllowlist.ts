// Emails allowed to create an account at all — separate from
// MARKMAN_ADMIN_EMAILS, which only controls the elevated role a signup
// gets. Fails closed: an empty/unset list means nobody can sign up (this
// is a closed-beta gate, not an optional feature). Kept as its own tiny
// module so it can be unit-tested without pulling in the full better-auth
// stack.
//
// An entry starting with "@" authorizes an entire domain (e.g. "@acme.com"
// matches anyone@acme.com) instead of one address.
export function parseSignupAllowlist(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAuthorizedToSignUp(email: string, allowlist: string[]): boolean {
  const normalized = email.trim().toLowerCase();
  if (allowlist.includes(normalized)) return true;
  const at = normalized.indexOf("@");
  return at !== -1 && allowlist.includes(normalized.slice(at));
}
