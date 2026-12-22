import test from "node:test";
import assert from "node:assert/strict";
import { ledger, profiles } from "../src/lib/demo.ts";
import { analyse } from "../src/lib/finance.ts";

test("six balanced histories, complete months, purchases on same date and paired transfers", () => {
  assert.equal(profiles.length, 6);
  for (const p of profiles) {
    const rows = ledger(p.id);
    const balances = [p.openingOre, p.savingsOre];
    assert.ok(new Set(rows.map(t => t.bookedOn.toISOString() + t.category)).size < rows.length);
    const transfers = new Map<string, number>();
    for (const t of rows) {
      balances[Number(t.saving)] += t.amountOre;
      assert.ok(balances.every(b => b >= 0), p.id + " " + t.bookedOn.toISOString());
      if (t.kind === "transfer")
        transfers.set(t.link, (transfers.get(t.link) ?? 0) + t.amountOre);
      if (t.kind === "refund")
        assert.ok(rows.some(x => x.id === t.link && x.category === t.category && -x.amountOre >= t.amountOre));
    }
    assert.ok(transfers.size && [...transfers.values()].every(v => v === 0));
    const a = analyse(rows);
    assert.equal(a.months.length, 36);
    assert.equal(a.missing.length, 0);
    assert.ok(a.recurring.length > 0);
    assert.ok(a.seasonal.length > 0);
    assert.equal(a.net, a.income - a.expenses + a.financing);
  }
});
const row = (amountOre: number, kind: string, month = 1) => ({ ...ledger("sara")[0], bookedOn: new Date(Date.UTC(2025, month - 1, 2)), amountOre, kind, category: "Mat", fixed: false });

test("financing, refunds, transfers and cash remaining", () => {
  const a = analyse([row(400, "income"), row(900, "loan"), row(-1300, "expense"), row(100, "refund"), row(-20, "principal"), row(300, "transfer"), row(-300, "transfer")]);
  assert.equal(a.net, 80);
  assert.equal(a.expenses, 1200);
  assert.equal(a.income, 400);
  assert.equal(a.variable, 1200);
  assert.equal(a.rate, null);
  assert.equal(a.financing, 880);
});

test("gaps are unknown, zero income is observed, negative net and no false changes", () => {
  const a = analyse([row(-101, "expense"), row(-200, "expense", 3)]);
  assert.equal(a.missing.length, 34);
  assert.equal(a.months[1].change, null);
  assert.equal(a.medianExpenses, 151);
  assert.equal(a.rate, null);
  assert.equal(a.net, -301);
  assert.equal(analyse([]).meanIncome, null);
});

test("fixed costs, refunds across months, exact category shares and negative rates", () => {
  const a = analyse([row(200, "income"), { ...row(-300, "expense"), fixed: true }, row(50, "refund", 2)]);
  assert.equal(a.fixed, 300);
  assert.equal(a.variable, -50);
  assert.equal(a.rate, -2500);
  assert.equal(a.categories[0].share, 10000);
  assert.equal(a.months[1].remaining, 50);
  assert.equal(a.trend, null);
});

test("changes require consecutive months and complete years for year-over-year comparison", () => {
  const a = analyse(ledger("familj"));
  assert.equal(a.trend, 3036443);
  assert.ok(a.categories.some(c => c.category === "Livsmedel" && c.delta! > 0));
  assert.ok(a.unusual.length);
  assert.deepEqual(a.seasonal, ["07", "12"]);
  assert.equal(a.months[0].change, null);
  assert.equal(a.months[1].change, a.months[1].remaining - a.months[0].remaining);
  assert.ok(a.recurring.some(r => r.merchant === "Spotify" && r.count === 12));
});

test("adjacent change, mean, median, rate and savings before transfers", () => {
  const a = analyse([row(100, "income"), row(300, "income", 2), row(-200, "expense", 2), row(200, "income", 3)]);
  assert.equal(a.months[1].change, 0);
  assert.equal(a.meanIncome, 200);
  assert.equal(a.medianIncome, 200);
  assert.equal(a.rate, 6667);
  assert.equal(a.meanExpenses, 67);
  assert.equal(a.medianExpenses, 0);
});
