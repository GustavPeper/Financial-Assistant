import { z } from "zod";
export const schema = z.strictObject({
  overview: z.string(),
  insights: z.array(z.strictObject({ id: z.string(), text: z.string() })),
  next: z.strictObject({ id: z.string(), text: z.string() })
});
export type Analysis = z.infer<typeof schema>;
export type Input = {
  system: string;
  context: string;
};
export type Usage = {
  input: number;
  output: number;
  cached: number;
};
export type Generate = (input: Input, signal: AbortSignal) => Promise<{
  data: unknown;
  usage?: Usage;
}>;
export type Provider = "mock" | "openai" | "anthropic";
const prices = new Map([["gpt-5-mini", [.25, 2, .025]], ["claude-haiku-4-5", [1, 5, .1]]]);

export function price(model: string, u: Usage) {
  const rates = prices.get(model);
  return rates ? ((u.input - u.cached) * rates[0] + u.output * rates[1] + u.cached * rates[2]) / 1e6 : null;
}

export function budget(usd: number) {
  if (!Number.isFinite(usd) || usd <= 0)
    throw Error("Positive USD budget required");
  let remaining = usd;
  return (model: string, maxOutput: number) => {
    // Reserve the entire short-context upper bound. Never release uncertain attempts.
    const cap = price(model, { input: model === "gpt-5-mini" ? 400000 : 200000, output: maxOutput, cached: 0 });
    if (cap === null || cap > remaining)
      throw Error("Budget or model pricing");
    remaining -= cap;
  };
}

export function sdk(provider: Exclude<Provider, "mock">, model: string, key: string, transport?: typeof fetch, maxOutput = 1600, contract: z.ZodObject = schema): Generate {
  if (!key || !model)
    throw Error("Missing configuration");
  return async ({ system, context }, signal) => {
    const opts = { apiKey: key, maxRetries: 0, fetch: transport };
    if (provider === "openai") {
      const [{ default: OpenAI }, { zodTextFormat }] = await Promise.all([import("openai"), import("openai/helpers/zod")]);
      const res = await new OpenAI(opts).responses.parse({ model, instructions: system, input: context,
        store: false, max_output_tokens: maxOutput, text: { format: zodTextFormat(contract, "response") } }, { signal });
      const u = res.usage;
      return { data: res.status === "completed" ? res.output_parsed : null,
        usage: u ? { input: u.input_tokens, output: u.output_tokens, cached: u.input_tokens_details?.cached_tokens ?? 0 } : undefined };
    }
    const [{ default: Anthropic }, { zodOutputFormat }] = await Promise.all([import("@anthropic-ai/sdk"), import("@anthropic-ai/sdk/helpers/zod")]);
    const res = await new Anthropic(opts).messages.parse({ model, system, messages: [{ role: "user", content: context }],
      max_tokens: maxOutput, output_config: { format: zodOutputFormat(contract) } }, { signal });
    const u = res.usage, cached = u.cache_read_input_tokens ?? 0;
    return { data: res.stop_reason === "end_turn" ? res.parsed_output : null, usage: { input: u.input_tokens + cached, output: u.output_tokens, cached } };
  };
}
