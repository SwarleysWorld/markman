// Handles both the current COMPARISON shape ({subject, references}) and
// the v1 shape every other mode still uses, and still on old stored
// COMPARISON rows from before v1.1 ({patents: [...]}) — old history
// entries must keep rendering correctly, not just new ones. Kept out of
// history/page.tsx so it's directly unit-testable.
export function summarizeInputSummary(inputSummary: unknown): string {
  if (!inputSummary || typeof inputSummary !== "object") return "—";
  const s = inputSummary as Record<string, unknown>;

  if (s.subject && typeof s.subject === "object" && Array.isArray(s.references)) {
    const subject = (s.subject as { identifier: string }).identifier;
    const references = (s.references as { identifier: string }[]).map((r) => r.identifier);
    return `${subject} vs. ${references.join(", ")}`;
  }

  if (Array.isArray(s.patents)) {
    return (s.patents as { identifier: string }[]).map((p) => p.identifier).join(", ");
  }

  return "—";
}
