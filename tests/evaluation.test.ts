import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate } from "../evals/cases.ts";
import { run } from "../src/lib/ai/service.ts";
import { analyse } from "../src/lib/finance.ts";
import { ledger } from "../src/lib/demo.ts";

test("goldens and adverse cases pass with no external calls", async () => {
  const rows = await evaluate({});
  assert.ok(rows.length >= 14);
  assert.deepEqual(rows.filter(r => !r.pass), []);
});

test("transient error retries once and invalid data does not retry", async () => {
  let calls = 0;
  const { trace } = await run(analyse(ledger("eva")), { generate: async () => {
      if (!calls++)
        throw { status: 429 };
      return { data: "bad" };
    } });
  assert.deepEqual(trace.errors, ["http-429", "schema"]);
  assert.equal(calls, 2);
});

test("changing the ledger changes the main observation", async () => {
  const rows = ledger("amir");
  const a = await run(analyse(rows));
  const b = await run(analyse(rows.filter(r => r.kind !== "income")));
  assert.notEqual(a.result.cards[0].id, b.result.cards[0].id);
  assert.equal(b.result.cards[0].id, "deficit");
});
