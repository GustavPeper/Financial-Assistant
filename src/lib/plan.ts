import { z } from "zod";

const money = z.int().min(0).max(100_000_000_00);
const result = z.int();
export const terms = z.strictObject({
  income: money,
  expenses: money,
  repayments: money,
  upcoming: money,
  reserve: money,
  home: money,
  target: money,
  monthly: money.positive(),
  months: z.int().min(1).max(600),
  deposit: money.nullable(),
  experience: z.enum(["new", "experienced"]),
  access: z.enum(["soon", "later"]),
  risk: z.enum(["cautious", "accept"]),
  etf: money.positive(),
});
export const draft = terms.partial().extend({
  strategy: z.enum(["reserve", "recovery", "flexible", "combined"]).optional(),
  cut: money.optional(),
  hypothetical: z.boolean().optional(),
  constraint: z.enum(["protectHousing", "protectTravel", "protectFamily", "liquidity", "none"]).optional(),
  job: z.boolean().optional(),
  saving: z.boolean().optional(),
  investing: z.boolean().optional(),
  housing: z.boolean().optional(),
  tentative: z.boolean().optional(),
  priority: z.enum(["A", "B", "neither"]).optional(),
  example: money.optional(),
  pendingRent: z.boolean().optional(),
});
export type Draft = z.infer<typeof draft>;
type Terms = z.infer<typeof terms>;
export const overview = z.strictObject({ observed: z.int().min(0).max(12), average: result.nullable() });
export function getFinancialOverview(rows: { month: string; remaining: number; borrowed: number }[]) {
  const year = z
    .array(z.object({ remaining: result, borrowed: money }))
    .max(12)
    .parse(rows.filter((row) => row.month.startsWith("2025-")));
  return overview.parse({
    observed: year.length,
    average: year.length
      ? Math.round(year.reduce((sum, m) => sum + m.remaining - m.borrowed, 0) / year.length)
      : null,
  });
}

const cash = terms.pick({ income: true, expenses: true, repayments: true, upcoming: true });
export function calculateMonthlyCapacity(input: unknown) {
  const p = cash.strip().parse(input);
  return result.parse(p.income - p.expenses - p.repayments - p.upcoming);
}
export function evaluateSpendingChanges(input: unknown, increase: number) {
  const p = cash.strip().parse(input);
  return calculateMonthlyCapacity({ ...p, expenses: p.expenses + money.parse(increase) });
}
export function calculateEmergencyReserve(input: unknown) {
  const p = terms.pick({ reserve: true, target: true }).strip().parse(input);
  return money.parse(Math.max(0, p.target - p.reserve));
}

export const financialPlan = terms
  .extend({ choice: z.enum(["A", "B"]) })
  .refine((p) => p.monthly <= calculateMonthlyCapacity(p) && p.etf <= p.monthly);
const projection = z.strictObject({
  reserve: result,
  reserveGap: result,
  home: result,
  shortfall: result.nullable(),
  invested: result,
  monthlyHome: result,
  monthlyETF: result,
});

export function simulateSavingsPlan(input: Terms, choice: "A" | "B") {
  const p = financialPlan.parse({ ...input, choice });
  let gap = calculateEmergencyReserve(p),
    home = p.home,
    invested = 0;
  const monthlyETF = choice === "A" ? 0 : p.etf;
  for (let month = 0; month < p.months; month++) {
    const buffer = Math.min(gap, p.monthly);
    gap -= buffer;
    const available = p.monthly - buffer;
    const contribution = Math.min(monthlyETF, available);
    invested += contribution;
    home += available - contribution;
  }
  return projection.parse({
    home,
    invested,
    monthlyETF,
    monthlyHome: p.monthly - monthlyETF,
    reserve: Math.max(p.reserve, p.target) - gap,
    reserveGap: gap,
    shortfall: p.deposit === null ? null : Math.max(0, p.deposit - home),
  });
}
export function comparePlans(input: Terms) {
  const A = simulateSavingsPlan(input, "A"),
    B = simulateSavingsPlan(input, "B");
  return { A, B, difference: result.parse(A.home - B.home) };
}
export const simplePlan = z
  .discriminatedUnion("choice", [
    z.strictObject({ choice: z.literal("flexible"), monthly: terms.shape.monthly }),
    z.strictObject({
      choice: z.literal("reserve"),
      monthly: terms.shape.monthly,
      target: money.positive(),
      reserve: money,
    }),
    cash.extend({ choice: z.literal("recovery"), cut: money.positive() }),
  ])
  .refine((p) =>
    p.choice === "reserve" ? p.target > p.reserve : p.choice !== "recovery" || p.cut <= p.expenses,
  );
export type SimplePlan = z.infer<typeof simplePlan>;
export const storedPlan = z.union([financialPlan, simplePlan]);
export type Saved = { data: z.infer<typeof storedPlan>; version: number; confirmedAt: string };
export function simpleDraft(p: Draft) {
  if (p.hypothetical) return;
  const { income, expenses, upcoming, repayments, cut, monthly, target, reserve, strategy: choice } = p;
  const data =
    choice === "recovery"
      ? { choice, income, expenses, upcoming, repayments, cut }
      : choice === "reserve"
        ? { choice, target, reserve, monthly }
        : { choice, monthly };
  if (
    choice === "reserve" &&
    monthly &&
    cash.strip().safeParse(p).success &&
    monthly > calculateMonthlyCapacity(p)
  )
    return;
  return simplePlan.safeParse(data).data;
}
export function simpleOutcome(p: SimplePlan) {
  if (p.choice === "recovery") return { afterCut: calculateMonthlyCapacity(p) + p.cut };
  if (p.choice === "reserve") return { monthsToGoal: Math.ceil((p.target - p.reserve) / p.monthly) };
  return { ceiling: p.monthly };
}
