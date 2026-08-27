// Anthropic API list pricing, USD per 1M tokens. Update this if Sonnet 5's
// published rate changes — it feeds the admin margin dashboard's
// apiCostUsdCents figure, so a stale value here silently understates or
// overstates true cost against the price actually charged.
export const MODEL_ID = "claude-sonnet-5";

export const MODEL_PRICING = {
  inputPerMillion: 2.0,
  outputPerMillion: 10.0,
};

export function computeApiCostUsdCents(inputTokens: number, outputTokens: number): number {
  const inputCost = (inputTokens / 1_000_000) * MODEL_PRICING.inputPerMillion;
  const outputCost = (outputTokens / 1_000_000) * MODEL_PRICING.outputPerMillion;
  return Math.round((inputCost + outputCost) * 100);
}
