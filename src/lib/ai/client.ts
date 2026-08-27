import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { SYSTEM_PROMPT, PROMPT_VERSION } from "./systemPrompt";
import { AnalysisResultSchema, type AnalysisResult } from "./schema";
import { MODEL_ID } from "./pricing";

const client = new Anthropic();

export interface RunAnalysisResult {
  result: AnalysisResult;
  modelId: string;
  promptVersion: string;
  inputTokens: number;
  outputTokens: number;
}

// A multi-reference comparison needs more room than a single-patent
// explanation — scale with how many patents are actually in the prompt
// rather than a flat ceiling, bounded so one run can't run away on cost
// or hit the max output any model in this tier supports.
function maxTokensFor(patentCount: number): number {
  return Math.min(64000, Math.max(8000, 8000 + patentCount * 2000));
}

// The single choke point every mode's API route calls through. The system
// prompt is identical on every call, on purpose — see systemPrompt.ts for
// why this constraint is enforced here rather than left to per-route
// discipline. Streaming (not client.messages.parse's non-streaming path)
// because a large multi-reference max_tokens risks the non-streaming HTTP
// timeout — this SDK version supports structured-output parsing on the
// streaming path too (ParsedMessage.parsed_output via .finalMessage()).
export async function runAnalysis(userMessage: string, patentCount: number = 1): Promise<RunAnalysisResult> {
  const stream = client.messages.stream({
    model: MODEL_ID,
    max_tokens: maxTokensFor(patentCount),
    system: SYSTEM_PROMPT,
    output_config: {
      effort: "high",
      format: zodOutputFormat(AnalysisResultSchema),
    },
    messages: [{ role: "user", content: userMessage }],
  });

  const response = await stream.finalMessage();

  if (!response.parsed_output) {
    throw new Error("Claude response did not parse against the expected schema.");
  }

  return {
    result: response.parsed_output,
    modelId: MODEL_ID,
    promptVersion: PROMPT_VERSION,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
  };
}
