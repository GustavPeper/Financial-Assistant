import { z } from "zod";
import { available, type Engine } from "./interpret.ts";
import { sdk, type Generate } from "./providers.ts";
import { proposal } from "./model-turn.ts";

export function assistantProvider(
  provider: Engine,
  env: Record<string, string | undefined>,
  transport = fetch,
  contract: z.ZodObject = proposal,
): Generate {
  if (!available(env).includes(provider)) throw Error("Disabled");
  if (provider !== "ollama") {
    const prefix = provider.toUpperCase();
    return sdk(provider, env[prefix + "_MODEL"]!, env[prefix + "_API_KEY"]!, transport, 1200, contract);
  }
  const model = env.OLLAMA_MODEL || "qwen3:4b";
  if (/cloud/i.test(model)) throw Error("Local only");
  return async ({ system, context }, signal) => {
    const res = await transport("http://127.0.0.1:11434/api/chat", {
      signal,
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        think: false,
        format: z.toJSONSchema(contract),
        options: { temperature: 0, num_predict: 1200 },
        messages: [
          { role: "system", content: system },
          { role: "user", content: context },
        ],
      }),
    });
    if (!res.ok) throw Error("Unavailable");
    const reply = await res.json();
    if (!reply.done || reply.done_reason === "length") throw Error("Incomplete");
    return { data: JSON.parse(reply.message.content) };
  };
}
