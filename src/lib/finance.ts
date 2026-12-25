import type { Entry } from "./demo.ts";
type Posting = Pick<Entry, "amountOre" | "bookedOn"> & {
  kind?: string;
};
const month = (d: Date) => d.toISOString().slice(0, 7);
const calendar = Array.from({ length: 36 }, (_, i) => month(new Date(Date.UTC(2023, i, 1))));
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const mean = (v: number[]) => v.length ? Math.round(sum(v) / v.length) : null;

function median(v: number[]) {
  const s = [...v].sort((a, b) => a - b);
  return mean(s.slice(Math.floor((s.length - 1) / 2), Math.floor(s.length / 2) + 1));
}
const spending = (r: Posting) => r.kind === "refund" || r.kind === "expense";

function aggregate(rows: Posting[]) {
  const map = new Map<string, {
    income: number;
    expenses: number;
    financing: number;
    borrowed: number;
  }>();
  for (const r of rows) {
    const n = r.amountOre, key = month(r.bookedOn);
    if (!Number.isSafeInteger(n))
      throw Error("Invalid öre");
    const a = map.get(key) ?? { income: 0, expenses: 0, financing: 0, borrowed: 0 };
    if (r.kind === "loan") a.borrowed += n;
    if (spending(r) || (!r.kind && n < 0))
      a.expenses -= n;
    else if (r.kind === "loan" || r.kind === "principal")
      a.financing += n;
    else if (!r.kind || r.kind === "income")
      a.income += n;
    else if (r.kind !== "transfer")
      throw Error("Unknown posting");
    map.set(key, a);
  }
  return Array.from(map).sort(([a], [b]) => a.localeCompare(b)).map(([month, a]) => ({
    month, ...a, remaining: a.income - a.expenses + a.financing
  }));
}

export function monthlyTotals(rows: Posting[]) {
  return aggregate(rows).map(({ month, income, expenses, remaining }) => ({ month, income, expenses, remaining }));
}

export function analyse(rows: Entry[]) {
  const all = aggregate(rows);
  const missing = calendar.filter(k => !all.some(m => m.month === k));
  const months = all.map((m, i) => {
    const prev = all[i - 1];
    return { ...m, change: prev && calendar.indexOf(m.month) === calendar.indexOf(prev.month) + 1 ? m.remaining - prev.remaining : null };
  });
  const recent = months.filter(m => m.month.startsWith("2025"));
  const prev = months.filter(m => m.month.startsWith("2024"));
  const year = rows.filter(r => month(r.bookedOn).startsWith("2025"));
  const costs = year.filter(spending);
  const incomes = recent.map(m => m.income), expensesList = recent.map(m => m.expenses);
  const income = sum(incomes), expenses = sum(expensesList), financing = sum(recent.map(m => m.financing));
  const fixed = -sum(costs.filter(r => r.fixed).map(r => r.amountOre)) || 0;
  const categories = Array.from(new Set(costs.map(r => r.category))).map(category => {
    const amount = -sum(costs.filter(r => r.category === category).map(r => r.amountOre));
    const before = -sum(rows.filter(r => spending(r) && r.category === category && month(r.bookedOn).startsWith("2024")).map(r => r.amountOre));
    return { category, amount, share: expenses > 0 ? Math.round(amount * 10000 / expenses) : null, delta: prev.length === 12 && recent.length === 12 ? amount - before : null };
  }).sort((a, b) => b.amount - a.amount);
  const recurring = Array.from(new Set(costs.filter(r => r.fixed).map(r => r.merchant))).flatMap(merchant => {
    const items = costs.filter(r => r.merchant === merchant && r.fixed);
    const amounts = items.map(r => -r.amountOre);
    const count = new Set(items.map(r => month(r.bookedOn))).size;
    return count >= 6 && Math.max(...amounts) <= 1.2 * Math.min(...amounts) ? [{ merchant, count, amount: sum(amounts) }] : [];
  });
  const baseline = median(expensesList);
  const deviation = median(expensesList.map(n => Math.abs(n - (baseline ?? 0))));
  const unusual = recent.filter(m => recent.length >= 6 && m.expenses > (baseline ?? 0) + Math.max(100000, 3 * (deviation ?? 0)));
  const seasonal = calendar.slice(0, 12).flatMap(k => {
    const matching = months.filter(m => m.month.endsWith(k.slice(-2)));
    return matching.length === 3 && matching.every(m => {
      const peers = months.filter(p => p.month.slice(0, 4) === m.month.slice(0, 4));
      return peers.length === 12 && m.expenses > 1.1 * (median(peers.map(p => p.expenses)) ?? 0);
    }) ? [k.slice(-2)] : [];
  });
  const net = income - expenses + financing;
  const meanIncome = mean(incomes);
  return { months, missing, income, expenses, financing, net, fixed, variable: expenses - fixed, categories, recurring, unusual, seasonal,
    count: recent.length, meanIncome, medianIncome: median(incomes), meanExpenses: mean(expensesList), medianExpenses: baseline,
    meanNet: mean(recent.map(m => m.remaining)), deficits: recent.filter(m => m.remaining < 0).length,
    rate: income > 0 && !year.some(r => r.kind === "loan") ? Math.round((income - expenses) * 10000 / income) : null,
    incomeRange: recent.length >= 3 ? Math.max(...incomes) - Math.min(...incomes) : null,
    trend: prev.length === 12 && recent.length === 12 ? expenses - sum(prev.map(m => m.expenses)) : null,
    savingsChange: sum(rows.filter(r => r.saving).map(r => r.amountOre)) };
}
export type Metrics = ReturnType<typeof analyse>;
