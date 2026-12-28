import assert from "node:assert/strict";
import { createClient } from "../src/lib/client";
import { meteredChat } from "../src/lib/ai/chat-budget";

const url = new URL(process.env.DATABASE_URL ?? "");
if (url.hostname !== "127.0.0.1" || url.search || !/^\/financial_assistant_test_\d+$/.test(url.pathname))
  throw Error("Requires disposable loopback test database");
const db = createClient(url.href);
const month = new Date().toISOString().slice(0, 7);
try {
  const original = await db.chatSpend.findUnique({ where: { month } });
  const base = Number(original?.committedMicro ?? 0n);
  const ceiling = (base + 1500000) / 1e6;
  let calls = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const generate = meteredChat(db, "gpt-6.3-astra", ceiling, async () => {
    calls++;
    await gate;
    return { data: {}, usage: { input: 100, output: 20, cached: 0 } };
  });
  const call = () => generate({ system: "", context: "" }, AbortSignal.timeout(10000));
  const pending = [call(), call()];
  try {
    await assert.rejects(Promise.race(pending), /budget/);
  } finally {
    release();
  }
  const settled = await Promise.allSettled(pending);
  assert.equal(settled.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(calls, 1);
  const result = await db.chatSpend.findUniqueOrThrow({ where: { month } });
  assert.equal(result.committedMicro, BigInt(base + 1600));
  assert.equal(result.outputTokens, (original?.outputTokens ?? 0n) + 20n);
  assert.equal(result.inputTokens, (original?.inputTokens ?? 0n) + 100n);
  console.log("Concurrent hold and usage reconciliation verified without provider calls.");
} finally {
  await db.$disconnect();
}
