import test from "node:test";
import assert from "node:assert/strict";
import { request, respond } from "../src/lib/assistant.ts";
import {
  getFinancialOverview,
  financialPlan,
  comparePlans,
  calculateMonthlyCapacity,
} from "../src/lib/plan.ts";
import { journey, original, development } from "../evals/assistant.ts";
import { ledger } from "../src/lib/demo.ts";
import { analyse } from "../src/lib/finance.ts";

const history = getFinancialOverview(analyse(ledger("amir")).months);
const base = { profile: "amir", provider: "offline", language: "sv", draft: {}, recent: [] };
async function run(messages: string[]) {
  let reply;
  const recent: string[] = [];
  for (const message of messages) {
    reply = await respond(
      request.parse({
        ...base,
        message,
        draft: reply?.draft ?? {},
        language: reply?.language ?? "sv",
        recent: recent.slice(-6),
      }),
      history,
    );
    recent.push(message, reply.text);
  }
  return reply!;
}
test("multi-goal opening and contribution-only revision", async () => {
  const start = await run([original]);
  assert.equal(start.language, "sv");
  assert.match(start.text, /efter skatt/);
  assert.match(start.text, /utgifter/);
  assert.equal(start.draft.tentative, true);
  assert.equal(start.draft.income, undefined);
  const a = await run(journey);
  assert.equal(a.plan?.deposit, null);
  assert.equal(a.comparison?.A.home, 60000000);
  assert.equal(a.comparison?.B.invested, 5800000);
  assert.equal(a.comparison?.B.reserve, 3000000);
  assert.equal(a.evidence.capacity, 1050000);
  const b = await run([...journey, "three years earlier", "rent increases by 6000"]);
  assert.equal(b.draft.months, 84);
  assert.equal(b.evidence.gap, 50000);
  assert.equal(b.plan, undefined);
});
test("follow-up amounts revise the right commitment and keep speculative returns out", async () => {
  const a = await run([
    "My expenses are 18,000 and my income is 30,000",
    "No debt or large expenses",
    "What happens if my rent increases?",
    "500",
  ]);
  assert.equal(a.draft.expenses, 1850000);
  assert.equal(a.draft.income, 3000000);
  const b = await run([...journey, "What happens if my rent increases?", "500", "Could I invest more?"]);
  assert.equal(b.evidence.capacity, 1000000);
  assert.equal(b.evidence.redirect, 450000);
  assert.equal((await run(["ETF 5%"])).draft.etf, undefined);
  assert.equal((await run(["Student loan 20000"])).draft.income, undefined);
});
test("reserve paid first including partial months, totals conserved", async () => {
  const p = (await run(journey)).plan!;
  for (const target of [0, 1000000, 1444444, 99999999]) {
    const rows = comparePlans({ ...p, target });
    for (const row of [rows.A, rows.B]) {
      assert.equal(row.reserve + row.home + row.invested, p.reserve + p.home + p.monthly * p.months);
      assert.ok(!row.reserveGap || !row.invested);
    }
  }
  assert.ok(!financialPlan.safeParse({ ...p, monthly: 2000000, choice: "A" }).success);
  assert.ok(!financialPlan.safeParse({ ...p, choice: "A", transcript: original }).success);
  assert.equal(calculateMonthlyCapacity({ ...p, borrowed: 999999 }), 1050000);
  assert.equal(getFinancialOverview([{ month: "2025-02", remaining: 500, borrowed: 600 }]).average, -100);
});
for (const [id, [category, messages, expected]] of development.entries()) {
  test(category + " conversation " + id, async () => {
    const reply = await run(messages);
    for (const [key, value] of Object.entries(expected))
      assert.equal(Reflect.get(reply.draft, key), value, key);
  });
}
