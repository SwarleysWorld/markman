import { DATA_PREAMBLE, renderPatentDataBlock, renderExtractedElementsBlock, type PatentInput, type ExtractedPatentClaims } from "./shared";

export function buildPatentVsProductUserMessage(
  patent: PatentInput,
  accusedProductDescription: string,
  extraction: ExtractedPatentClaims[],
): string {
  return [
    "TASK: Compare this patent's claims against the described product/process, for a patent litigator who may not have a technical background.",
    "",
    "Remember: you are NOT being asked for — and must not give — an infringement opinion. The user wants a technical comparison only: what the claims technically cover, what the product/process technically does, and where the underlying technical concepts appear related in wording or substance, even when the terminology differs.",
    "",
    "Populate patentSummaries with one entry for the patent (a clear, accurate, de-jargoned explanation of what its claims actually cover).",
    "Populate relatedConcepts with claim elements that appear to describe technical concepts present in the accused product/process description — for each, name the concept, explain the technical relationship in plain language, and quote or closely paraphrase the specific claim language alongside the specific part of the product description it appears related to. If the product description doesn't map onto the claims at all, say so plainly.",
    "Populate elementComparison with one row per numbered element of the patent's independent claim(s) (use the extracted_elements breakdown below as your element numbering and wording — verify it against the claims text first). For each element: explain in plain language what it requires, and — using a single synthetic reference identifier equal to the patent's own identifier plus \"(accused product)\" — record whether the product/process description appears to describe something related to that specific element, quoting or closely paraphrasing the relevant part of the description. If an element has no related language in the description, still include the row with an empty matches array. This is a technical mapping exercise, not a stand-in for the infringement opinion this tool does not give.",
    "Populate technicalBackground with context a non-specialist would want to understand why a given similarity might matter technically.",
    "Populate worthCloserLook with genuinely ambiguous or borderline technical points — framed as open questions for the attorney's own judgment, never as conclusions, and never as a stand-in for the infringement opinion this tool does not give.",
    "",
    DATA_PREAMBLE,
    renderPatentDataBlock(patent),
    renderExtractedElementsBlock(patent.identifier, extraction),
    `<accused_product_description>\n${accusedProductDescription}\n</accused_product_description>`,
  ].join("\n");
}
