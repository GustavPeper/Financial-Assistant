export type History = { months: { month: string; income: number; remaining: number; borrowed: number }[] };

export type Goal = { targetOre: number; months: number; allocatedOre: number };

// Historical stress test of a constant monthly payment. No interest or return assumed.
export function scenario(metrics: History, goal: Goal) {
  const { targetOre, allocatedOre, months } = goal;
  if (![targetOre, allocatedOre, months].every(Number.isSafeInteger) ||
      months <= 0 || targetOre <= 0 || allocatedOre < 0 || targetOre > Number.MAX_SAFE_INTEGER / 12) {
    throw new RangeError("Invalid savings goal");
  }
  const requiredOre = Math.ceil(Math.max(0, targetOre - allocatedOre) / months);
  const balances = metrics.months
    .filter(m => m.month.startsWith("2025-"))
    .map(m => m.remaining - m.borrowed);
  const annual = balances.length === 12 ? balances.reduce((sum, n) => sum + n, 0) : null;
  const annualMarginOre = annual === null ? null : annual - 12 * requiredOre;
  if (annualMarginOre !== null && !Number.isSafeInteger(annualMarginOre)) {
    throw new RangeError("Unsafe monetary total");
  }
  return {
    requiredOre,
    observed: balances.length,
    covered: balances.filter(n => n >= requiredOre).length,
    worstGapOre: balances.length ? Math.max(0, requiredOre - Math.min(...balances)) : null,
    annualMarginOre,
    breakEvenOre: annual === null ? null : Math.max(0, Math.ceil(-annual / 12)),
  };
}
