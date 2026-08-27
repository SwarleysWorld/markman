import { describe, it, expect } from "vitest";
import { parseSignupAllowlist, isAuthorizedToSignUp } from "@/lib/signupAllowlist";

describe("parseSignupAllowlist / isAuthorizedToSignUp", () => {
  it("authorizes an exact email match, trimmed and case-insensitive", () => {
    const list = parseSignupAllowlist(" Alice@Example.com, bob@example.com ,,");
    expect(isAuthorizedToSignUp("alice@example.com", list)).toBe(true);
    expect(isAuthorizedToSignUp("ALICE@EXAMPLE.COM", list)).toBe(true);
    expect(isAuthorizedToSignUp("carol@example.com", list)).toBe(false);
  });

  it("authorizes an entire domain via an @domain entry", () => {
    const list = parseSignupAllowlist("@acme.com");
    expect(isAuthorizedToSignUp("anyone@acme.com", list)).toBe(true);
    expect(isAuthorizedToSignUp("Someone.Else@ACME.com", list)).toBe(true);
    expect(isAuthorizedToSignUp("anyone@other.com", list)).toBe(false);
  });

  it("fails closed: undefined/empty means nobody is authorized", () => {
    expect(isAuthorizedToSignUp("anyone@example.com", parseSignupAllowlist(undefined))).toBe(false);
    expect(isAuthorizedToSignUp("anyone@example.com", parseSignupAllowlist(""))).toBe(false);
  });
});
