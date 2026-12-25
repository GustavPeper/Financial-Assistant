import test from "node:test";
import assert from "node:assert/strict";
import { ledger, profiles } from "../src/lib/demo.ts";
import { analyse } from "../src/lib/finance.ts";
import { scenario } from "../src/lib/planning.ts";

const goal = { targetOre: 6_000_000, months: 24, allocatedOre: 0 };

test("Amir can compare a goal with the actual distribution of monthly cash", () => {
  const metrics = analyse(ledger("amir"));
  const plan = scenario(metrics, goal);
  assert.equal(plan.requiredOre, 250_000);
  assert.equal(plan.covered, 10);
  assert.equal(plan.observed, 12);
  assert.equal(plan.worstGapOre, 526_171);
  assert.equal(plan.annualMarginOre, 6_770_227);
  assert.equal(scenario(metrics, { ...goal, months: 12 }).requiredOre, 500_000);
});

test("only money explicitly earmarked counts, with contributions rounded up to öre", () => {
  const metrics = analyse(ledger("eva"));
  assert.equal(scenario(metrics, { ...goal, allocatedOre: 5_999_900, months: 3 }).requiredOre, 34);
  assert.equal(scenario(metrics, { ...goal, allocatedOre: goal.targetOre }).requiredOre, 0);
});

test("borrowing cannot fund the scenario, principal stays an outflow and transfers cancel", () => {
  for (const profile of profiles) {
    const rows = ledger(profile.id);
    const plan = scenario(analyse(rows), goal);
    const expected = rows.filter(r => r.bookedOn.getUTCFullYear() === 2025 && !["transfer", "loan"].includes(r.kind))
      .reduce((sum, r) => sum + r.amountOre, 0);
    assert.equal(plan.annualMarginOre, expected - 12 * 250_000, profile.id);
  }
  assert.equal(scenario(analyse(ledger("noel")), goal).breakEvenOre, 632_270);
});

test("a missing month prevents a whole-year claim and unobserved values stay unknown", () => {
  const partial = scenario(analyse(ledger("elin").filter(r => r.bookedOn.getUTCMonth() !== 4)), goal);
  assert.equal(partial.observed, 11);
  assert.equal(partial.annualMarginOre, null);
  const empty = scenario(analyse([]), goal);
  assert.equal(empty.worstGapOre, null);
  assert.equal(empty.breakEvenOre, null);
});

test("reject invalid goal math before calculating", () => {
  for (const patch of [{ months: 0 }, { months: 1.2 }, { targetOre: -1 }, { allocatedOre: -1 }, { targetOre: Number.MAX_SAFE_INTEGER }]) {
    assert.throws(() => scenario(analyse([]), { ...goal, ...patch }));
  }
});
