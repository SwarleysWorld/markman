import { DATA_PREAMBLE, renderPatentDataBlock, type PatentInput } from "./shared";

// Stage 1 of the two-stage comparison pipeline. Purely mechanical
// decomposition — no comparison, no judgment about relatedness, nothing
// resembling a legal conclusion is even reachable from this task. Kept as
// its own template/call (see claimExtraction.ts) so its output is
// independently inspectable, per the plan's "each step validated/logged
// separately" requirement.
export function buildClaimExtractionUserMessage(patents: PatentInput[]): string {
  return [
    "TASK: For each patent below, decompose its independent claim(s) into discrete, numbered elements/limitations — the standard patent-claim-element convention (each element is one distinct requirement the claim recites, in the order it appears).",
    "",
    "For every patent, list every independent claim (there is sometimes more than one). For each independent claim, break its text into sequential elements. Preserve the claim's own wording for each element — this is decomposition, not paraphrasing; a later step will explain each element in plain language, so keep the actual claim text here.",
    "Do not include dependent claims. Do not compare patents to each other or comment on similarity — that happens in a separate step. This step only decomposes.",
    "",
    DATA_PREAMBLE,
    ...patents.map(renderPatentDataBlock),
  ].join("\n");
}
