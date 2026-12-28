import type { Metrics } from "./finance.ts";
import type { Profile } from "./demo.ts";
import { getFinancialOverview } from "./plan.ts";

const categories = [
  "Boende",
  "Livsmedel",
  "Utemat",
  "Shopping",
  "Transport",
  "Resor",
  "Abonnemang",
  "El",
  "Oförutsett",
  "Försäkring",
  "Barnomsorg",
];
export function profileContext(profile: Profile, metrics: Metrics) {
  const months = metrics.months.filter((m) => m.month.startsWith("2025-"));
  const summary = getFinancialOverview(months);
  const net = months.map((m) => m.remaining - m.borrowed);
  const incomes = months.map((m) => m.income);
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const complete = summary.observed === 12;
  const avg = (amount: number) => (months.length ? Math.round(amount / months.length) : null);
  const details = {
    overview: {
      year: 2025,
      observed: summary.observed,
      average: summary.average,
      deficitMonths: net.filter((x) => x < 0).length,
      loanMonths: months.filter((m) => m.borrowed > 0).length,
      incomeMean: metrics.meanIncome,
      expensesMean: metrics.meanExpenses,
      savingsBalance: metrics.missing.length ? null : profile.savingsOre + metrics.savingsChange,
    },
    income: {
      incomeLow: months.length ? Math.min(...incomes) : null,
      incomeHigh: months.length ? Math.max(...incomes) : null,
      medianIncome: metrics.medianIncome,
      borrowedTotal: sum(months.map((m) => m.borrowed)),
      repaymentsTotal: sum(months.map((m) => m.borrowed - m.financing)),
      zeroIncomeMonths: incomes.filter((n) => !n).length,
    },
    spending: {
      fixedMean: avg(metrics.fixed),
      variableMean: avg(metrics.variable),
      recurringMean: avg(sum(metrics.recurring.map((r) => r.amount))),
      expenseChangeVsPreviousYear: metrics.trend,
      categories: metrics.categories
        .filter((c) => categories.includes(c.category))
        .map((c) => ({ name: c.category, monthly: avg(c.amount), changeVsPreviousYear: c.delta })),
      unusual: metrics.unusual.map((m) => ({ date: m.month, expenses: m.expenses })),
    },
    cashFlow: months.map((m, i) => ({
      date: m.month,
      income: m.income,
      expenses: m.expenses,
      remaining: net[i],
      borrowing: m.borrowed,
    })),
    resilience: {
      worstMonth: net.length ? Math.min(...net) : null,
      bestMonth: net.length ? Math.max(...net) : null,
      shortfallTotal: sum(net.map((n) => Math.max(0, -n))),
      annualNet: complete ? sum(net) : null,
    },
  };
  return { ...summary, profile: { focus: profile.focus, ...details } };
}
export type History = ReturnType<typeof getFinancialOverview> &
  Partial<Pick<ReturnType<typeof profileContext>, "profile">>;

export function opening(context: ReturnType<typeof profileContext>) {
  const { overview: o, income, cashFlow } = context.profile;
  const money = (n: number) => new Intl.NumberFormat("sv-SE").format(n / 100) + " kr";
  if (!o.observed || o.average === null) return "Det saknas historik för 2025. Vad vill du börja med?";
  const period = o.observed === 12 ? "Under 2025" : "Under de " + o.observed + " redovisade månaderna 2025";
  if (o.loanMonths)
    return (
      period +
      " fick du lån under " +
      o.loanMonths +
      " månader. Vill du se hur budgeten ser ut utan lånade pengar?"
    );
  if (o.average < 0)
    return (
      period +
      " saknades i snitt " +
      money(-o.average) +
      " i månaden. Ska vi undersöka vilka utgifter som påverkade mest?"
    );
  if (income.incomeLow !== income.incomeHigh)
    return (
      period +
      " varierade inkomsten och " +
      o.deficitMonths +
      " månader gick minus. Vill du testa ett sparande som följer inkomsten?"
    );
  if (!o.deficitMonths)
    return (
      period +
      " blev det pengar över varje månad, i snitt " +
      money(o.average) +
      ". Hur skulle en ändrad inkomst påverka dig?"
    );
  return (
    period +
    " blev det pengar över " +
    cashFlow.filter((m) => m.remaining > 0).length +
    " av " +
    o.observed +
    " månader. Vill du se vad som hände under de dyrare månaderna?"
  );
}

export function historicalFit(history: History, monthly: number) {
  const rows = history.profile?.cashFlow;
  if (!rows?.length) throw Error("Missing history");
  return {
    fitMonths: rows.filter((m) => m.remaining >= monthly).length,
    flexibleTotal: rows.reduce((s, m) => s + Math.max(0, Math.min(monthly, m.remaining)), 0),
    fixedTotal: monthly * rows.length,
  };
}
