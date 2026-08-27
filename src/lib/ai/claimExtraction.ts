import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { SYSTEM_PROMPT, PROMPT_VERSION } from "./systemPrompt";
import { ClaimExtractionResultSchema, type ClaimExtractionResult } from "./schema";
import { MODEL_ID } from "./pricing";
import { buildClaimExtractionUserMessage } from "./templates/extractClaimElements";
import type { PatentInput } from "./templates/shared";

const client = new Anthropic();

export interface RunClaimExtractionResult {
  result: ClaimExtractionResult;
  modelId: string;
  promptVersion: string;
  inputTokens: number;
  outputTokens: number;
}

function maxTokensFor(patentCount: number): number {
  return Math.min(32000, Math.max(4000, 4000 + patentCount * 1500));
}

// Stage 1 of the two-stage comparison pipeline (see claimExtraction's
// template doc comment) — its own Claude call, same SYSTEM_PROMPT as
// every other call in this product (no call here ever skips it, even
// though this task has essentially no legal-conclusion surface), same
// streaming + structured-output pattern as client.ts's runAnalysis. One
// call covers every patent in the run.
export async function runClaimExtraction(patents: PatentInput[]): Promise<RunClaimExtractionResult> {
  const stream = client.messages.stream({
    model: MODEL_ID,
    max_tokens: maxTokensFor(patents.length),
    system: SYSTEM_PROMPT,
    output_config: {
      effort: "medium",
      format: zodOutputFormat(ClaimExtractionResultSchema),
    },
    messages: [{ role: "user", content: buildClaimExtractionUserMessage(patents) }],
  });

  const response = await stream.finalMessage();

  if (!response.parsed_output) {
    throw new Error("Claim extraction response did not parse against the expected schema.");
  }

  return {
    result: response.parsed_output,
    modelId: MODEL_ID,
    promptVersion: PROMPT_VERSION,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
  };
}
