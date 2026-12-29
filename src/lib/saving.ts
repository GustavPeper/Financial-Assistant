export type HistoryRow = { date: string; remaining: number };
export type Savings = {
  monthly: number;
  months: number;
  upcoming: number;
  due?: number;
  reserve: number;
  bufferGoal: number;
  bufferMonthly: number;
  target?: number;
};
export type Draft = Partial<Savings>;
export type Turn = { role: "user" | "assistant"; text: string };
export type Reply = {
  text: string;
  draft: Draft;
  rows: HistoryRow[];
  plan?: Savings;
  preview: boolean;
  offline: boolean;
};

const currency = new Intl.NumberFormat("sv-SE");
export const kr = (ore: number) => currency.format(ore / 100) + " kr";

export function provision(draft: Draft) {
  return Math.ceil((draft.upcoming ?? 0) / (draft.due ?? 1));
}

export function startingAmount(rows: HistoryRow[], costs: number) {
  if (new Set(rows.map(r => r.date)).size !== 12 || rows.length !== 12) return;
  const average = rows.reduce((sum, r) => sum + r.remaining, 0) / rows.length;
  return Math.max(0, Math.floor((average - costs) / 20000) * 10000);
}

export function fit(rows: HistoryRow[], plan: Savings) {
  const required = plan.monthly + provision(plan);
  return rows.filter(r => r.remaining < required).map(r =>
    new Date(r.date + "-01T00:00:00Z").toLocaleString("sv-SE", { month: "long", timeZone: "UTC" }));
}

export function schedule(plan: Savings) {
  if (!Object.values(plan).every(n => n === undefined || (Number.isSafeInteger(n) && n >= 0)) ||
      plan.months < 1 || plan.months > 600 || !plan.monthly || plan.bufferMonthly > plan.monthly)
    throw new RangeError("Kontrollera belopp och antal månader.");
  const rows = [];
  let reserve = plan.reserve, saved = 0;
  for (let i = 0; i < plan.months; i++) {
    const buffer = Math.min(plan.bufferMonthly, Math.max(0, plan.bufferGoal - reserve));
    const goal = Math.min(plan.monthly - buffer, (plan.target ?? Infinity) - saved);
    if (!goal && !buffer) break;
    reserve += buffer;
    saved += goal;
    rows.push({ buffer, goal, reserve, saved, total: reserve - plan.reserve + saved });
  }
  return rows;
}

export function comparison(rows: HistoryRow[], plan: Savings) {
  const tight = fit(rows, plan);
  if (!tight.length) return "Beloppet rymdes i alla redovisade månader under 2025. Din ekonomi kan ha ändrats.";
  const when = tight.length <= 3 ? "i " + new Intl.ListFormat("sv-SE").format(tight) :
    "under " + tight.length + " av " + rows.length + " månader";
  return "Med den här budgeten hade pengarna inte räckt " + when +
    " 2025. Minska eller pausa sparandet om du behöver pengarna till räkningar.";
}
