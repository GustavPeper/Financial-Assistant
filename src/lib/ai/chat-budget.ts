import type { createClient } from "../client.ts";
import type { Generate } from "./providers.ts";
import { rates } from "./assistant-budget.ts";

type DB = Pick<ReturnType<typeof createClient>, "chatSpend">;
export const maxBodyBytes = 48000;
// Bound the serialized SDK payload. Allow room for schema and message framing.
export function meteredChat(db: DB, model: string, limit: number, generate: Generate): Generate {
  return async (input, signal) => {
    const rate = rates.get(model);
    const cap = Math.floor(limit * 1e6);
    if (!rate || !Number.isSafeInteger(cap) || cap <= 0) throw Error("budget");
    const hold = 65536 * rate.maxInput + 1200 * rate.maxOutput;
    const month = new Date().toISOString().slice(0, 7);
    await db.chatSpend.upsert({ where: { month }, create: { month }, update: { month } });
    const reserved = await db.chatSpend.updateMany({
      where: { month, committedMicro: { lte: BigInt(cap - hold) } },
      data: { committedMicro: { increment: BigInt(hold) } },
    });
    if (!reserved.count) throw Error("budget");
    // Retain the reservation on uncertain billing, including transport errors.
    const response = await generate(input, signal);
    const u = response.usage;
    if (
      u &&
      [u.input, u.output, u.cached].every((n) => Number.isSafeInteger(n) && n >= 0) &&
      u.input >= u.cached
    ) {
      const cost = Math.ceil(
        (u.input - u.cached) * rate.input + u.cached * rate.cached + u.output * rate.output,
      );
      await db.chatSpend.update({
        where: { month },
        data: {
          committedMicro: { increment: BigInt(cost - hold) },
          inputTokens: { increment: BigInt(u.input) },
          outputTokens: { increment: BigInt(u.output) },
        },
      });
    }
    return response;
  };
}
export const boundedTransport: typeof fetch = async (url, init) => {
  if (typeof init?.body !== "string" || Buffer.byteLength(init.body) > maxBodyBytes) throw Error("budget");
  return fetch(url, { ...init, redirect: "error" });
};
