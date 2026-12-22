import test from "node:test";
import assert from "node:assert/strict";
import { profiles, ledger, monthlyTotals } from "../src/lib/demo.ts";

test("each fictional ledger is stable, unique per key and covers three complete years", () => {
  for (const { id } of profiles) {
    const rows = ledger(id);
    assert.deepEqual(rows, ledger(id));
    assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
    assert.ok(rows.every(r => r.profileId === id && Number.isSafeInteger(r.amountOre) && r.amountOre !== 0));
    const months = monthlyTotals(rows);
    assert.equal(months.length, 36);
    assert.equal(months[0].month, "2023-01");
    assert.equal(months.at(-1)?.month, "2025-12");
    assert.equal(months.reduce((sum, m) => sum + m.remaining, 0), rows.reduce((sum, r) => sum + r.amountOre, 0));
  }
});

test("date-only boundaries and deficits survive aggregation", () => {
  assert.deepEqual(monthlyTotals([
    { bookedOn: new Date("2025-01-01"), amountOre: 250 },
    { bookedOn: new Date("2024-12-31"), amountOre: -101 },
    { bookedOn: new Date("2024-12-01"), amountOre: 100 },
  ]), [
    { month: "2024-12", income: 100, expenses: 101, remaining: -1 },
    { month: "2025-01", income: 250, expenses: 0, remaining: 250 },
  ]);
});
