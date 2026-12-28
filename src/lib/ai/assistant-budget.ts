import type { Generate } from "./providers.ts";

// Standard USD per million tokens, including a conservative long-context ceiling.
// No web tools, prompt-cache writes or priority processing in the evaluator.
export const rates = new Map([
  ["gpt-6.3-astra", { input: 8, output: 40, cached: 0.4, maxInput: 16, maxOutput: 60 }],
  ["claude-sonnet-4-6", { input: 3, output: 15, cached: 0.3, maxInput: 6, maxOutput: 22.5 }],
]);
export function evaluationBudget(model: string, usd: number) {
  const rate = rates.get(model);
  if (!rate || !Number.isFinite(usd) || usd <= 0) throw Error("Unknown model or invalid budget");
  const reservation = 1_100_000 * rate.maxInput + 1200 * rate.maxOutput;
  let remaining = Math.floor(usd * 1e6),
    spent = 0,
    unknown = false;
  return {
    cost: () => (unknown ? null : spent / 1e6),
    wrap:
      (generate: Generate): Generate =>
      async (input, signal) => {
        if (remaining < reservation) throw Error("budget");
        remaining -= reservation;
        unknown = true;
        const result = await generate(input, signal);
        const u = result.usage;
        if (
          u &&
          [u.input, u.cached, u.output].every((n) => Number.isSafeInteger(n) && n >= 0) &&
          u.input >= u.cached
        ) {
          const long = u.input > 200000;
          const amount = Math.ceil(
            long
              ? u.input * rate.maxInput + u.output * rate.maxOutput
              : (u.input - u.cached) * rate.input + u.cached * rate.cached + u.output * rate.output,
          );
          spent += amount;
          remaining += reservation - amount;
          unknown = remaining + spent < Math.floor(usd * 1e6);
        }
        return result;
      },
  };
}
