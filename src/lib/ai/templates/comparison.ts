import { DATA_PREAMBLE, renderPatentDataBlock, renderExtractedElementsBlock, type PatentInput, type ExtractedPatentClaims } from "./shared";

export function buildComparisonUserMessage(
  subject: PatentInput,
  references: PatentInput[],
  extraction: ExtractedPatentClaims[],
): string {
  const referenceList = references.map((r) => r.identifier).join(", ");

  return [
    `TASK: Compare one subject patent (${subject.identifier}) against ${references.length} reference patent${references.length === 1 ? "" : "s"} (${referenceList}) for a patent litigator who may not have a technical background. This is the tool's core job — give it the most space and the clearest presentation of anything you produce.`,
    "",
    "Populate patentSummaries with one entry for the subject and one entry for each reference (a clear, accurate, de-jargoned explanation of what each patent's claims actually cover).",
    "Populate relatedConcepts with every claim element or piece of terminology in the subject that appears to describe an overlapping or related technical concept with ANY of the references — even where the wording, structure, or terminology differs. For each entry: name the concept, explain in plain language why the claims appear related technically, and include the actual claim language (quoted or closely paraphrased, with the patent identifier) from the subject AND from whichever reference(s) it relates to, so the attorney can see the basis for the connection themselves. A single concept may involve more than one reference if several references touch the same idea — say so.",
    "Populate elementComparison with one row per numbered element of the subject's independent claim(s) (use the extracted_elements breakdown below as your element numbering and wording — verify it against the claims text first). For each element: explain in plain language what it requires, and list every reference whose claim language appears to describe a related requirement for that specific element, quoting or closely paraphrasing the reference's own language. If an element has no related language in any reference, still include the row with an empty matches array and an explanation of what the element covers — never skip an element. This is the same non-conclusory finding-by-finding discipline as referenceCoverage below, just at element granularity instead of whole-reference granularity.",
    `Populate referenceCoverage with exactly one entry per reference (all ${references.length}) — for EVERY reference, state plainly whether you found notable technical overlap with the subject (hasNotableOverlap: true/false) and a one-sentence note either way. Never omit a reference from this list, and never manufacture overlap that isn't there: if a reference genuinely doesn't share related concepts with the subject, hasNotableOverlap should be false and the note should say so plainly. This field reports findings, not a strength or likelihood ranking.`,
    "Populate technicalBackground with context a non-specialist would want to understand why a given similarity might matter technically (what a term of art means, why a mechanism or architecture matters, what makes two approaches similar or different at a technical level).",
    "Populate worthCloserLook with genuinely ambiguous or borderline items — places where the claim language could be read multiple ways, or where you're not confident two concepts are really the same thing — framed as open questions for the attorney's own judgment, never as conclusions.",
    "",
    DATA_PREAMBLE,
    `<subject_patent>`,
    renderPatentDataBlock(subject),
    renderExtractedElementsBlock(subject.identifier, extraction),
    `</subject_patent>`,
    ...references.map(
      (r) =>
        `<reference_patent>\n${renderPatentDataBlock(r)}\n${renderExtractedElementsBlock(r.identifier, extraction)}\n</reference_patent>`,
    ),
  ].join("\n");
}
