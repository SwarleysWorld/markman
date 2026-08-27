import { DATA_PREAMBLE, renderPatentDataBlock, renderExtractedElementsBlock, type PatentInput, type ExtractedPatentClaims } from "./shared";

export function buildSinglePatentUserMessage(patent: PatentInput, extraction: ExtractedPatentClaims[]): string {
  return [
    "TASK: Explain this single patent's key claims in plain technical language for a patent litigator who may not have a technical background.",
    "",
    "Populate patentSummaries with one entry for this patent (a clear, accurate, de-jargoned explanation of what its claims actually cover). Use the extracted_elements breakdown below — a prior step's element-by-element decomposition of the independent claim(s) — to ground your explanation precisely in what the claim actually requires, element by element, rather than a loose paraphrase; verify it against the claims text first if anything looks off.",
    "Populate technicalBackground with any technical/scientific context a non-specialist would want in order to understand why the claimed approach works the way it does or what makes it notable.",
    "Populate worthCloserLook with any claim language that is genuinely ambiguous, unusually broad/narrow, or otherwise worth the attorney's own closer read — framed as open questions, not conclusions.",
    "Leave relatedConcepts and elementComparison as empty/null (there is nothing to compare against in this mode).",
    "",
    DATA_PREAMBLE,
    renderPatentDataBlock(patent),
    renderExtractedElementsBlock(patent.identifier, extraction),
  ].join("\n");
}
