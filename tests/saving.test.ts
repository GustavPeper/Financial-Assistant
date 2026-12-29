import test from "node:test";
import assert from "node:assert/strict";
import { schedule, startingAmount, fit } from "../src/lib/saving.ts";
import { analyse } from "../src/lib/finance.ts";
import { ledger, profiles } from "../src/lib/demo.ts";
import { profileContext } from "../src/lib/profile-context.ts";

const p = { monthly: 500000, bufferMonthly: 100000, reserve: 1000000, bufferGoal: 2000000,
  target: 4000000, months: 12, upcoming: 0 };
test("the selected split runs concurrently and stops at both targets", () => {
  const rows = schedule(p);
  assert.equal(rows.length, 10);
  assert.deepEqual(rows[0], { buffer: 100000, goal: 400000, saved: 400000, reserve: 1100000, total: 500000 });
  assert.equal(rows.at(-1)?.total, 5000000);
  const partial = schedule({ ...p, bufferGoal: 1100001 });
  assert.equal(partial[1].goal, 499999);
  assert.equal(partial[2].goal, 500000);
  assert.equal(partial.at(-1)?.total, 4100001);
  assert.equal(schedule({ ...p, bufferMonthly: 0 }).at(-1)?.reserve, p.reserve);
  assert.equal(schedule({ ...p, bufferMonthly: p.monthly })[0].goal, 0);
  assert.throws(() => schedule({ ...p, bufferMonthly: p.monthly + 1 }));
  assert.throws(() => schedule({ ...p, months: 601 }));
});

test("suggestions require complete coverage, respect upcoming costs and flag tight months", () => {
  const history = profileContext(profiles[1], analyse(ledger("amir"))).profile.cashFlow;
  assert.equal(startingAmount(history, 0), 400000);
  assert.equal(startingAmount(history, 200000), 300000);
  assert.equal(startingAmount(history, 900000), 0);
  assert.equal(startingAmount(history.slice(1), 0), undefined);
  assert.deepEqual(fit(history, p), ["juli", "december"]);
});
