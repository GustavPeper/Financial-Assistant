import { useState } from "react";
import { simplePlan, simpleOutcome, type SimplePlan, type Draft } from "@/lib/plan";

const kr = (n: number) => new Intl.NumberFormat("sv-SE").format(n / 100) + " kr";
export const labels = { reserve: "Buffert", flexible: "Flexibelt sparande", recovery: "Budget i balans" };
const questions = {
  monthly: "Sparbelopp per månad",
  target: "Buffertmål",
  reserve: "Nuvarande buffert",
  income: "Inkomst efter skatt utan lån",
  expenses: "Utgifter utan avbetalningar",
  repayments: "Avbetalningar",
  upcoming: "Avsättning för kommande utgifter",
  cut: "Minskade utgifter per månad",
};
export function IndependentSummary({ plan }: { plan: SimplePlan }) {
  const outcome = simpleOutcome(plan);
  if (plan.choice === "flexible")
    return (
      <p>Spara högst {kr(plan.monthly)} per månad av det som faktiskt blir över. Pausa vid underskott.</p>
    );
  if (plan.choice === "reserve")
    return (
      <p>
        Från {kr(plan.reserve)} till {kr(plan.target)} med {kr(plan.monthly)} i månaden. Det tar{" "}
        {outcome.monthsToGoal} månader utan ränta.
      </p>
    );
  return (
    <p>
      Netto {kr(plan.income)} · Utgifter {kr(plan.expenses)} · Avbetalningar {kr(plan.repayments)} ·
      Avsättningar {kr(plan.upcoming)}. Minska utgifterna med {kr(plan.cut)} per månad.{" "}
      {outcome.afterCut! < 0 ? "Saknas fortfarande" : "Kvar"} {kr(Math.abs(outcome.afterCut!))} per månad.
    </p>
  );
}
export function IndependentPlan({
  draft,
  busy,
  review,
}: {
  draft: Draft;
  busy: boolean;
  review: (p: SimplePlan) => void;
}) {
  const [kind, setKind] = useState<SimplePlan["choice"]>(
    draft.strategy && draft.strategy !== "combined" ? draft.strategy : "flexible",
  );
  const [error, setError] = useState(false);
  const fields: (keyof typeof questions)[] =
    kind === "recovery"
      ? ["income", "expenses", "repayments", "upcoming", "cut"]
      : kind === "reserve"
        ? ["reserve", "target", "monthly"]
        : ["monthly"];
  return (
    <details>
      <summary>Planera buffert, flexibelt sparande eller budget</summary>
      <label>
        Typ av plan{" "}
        <select
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as SimplePlan["choice"]);
            setError(false);
          }}
        >
          {Object.entries(labels).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <p>Ange belopp i kronor per månad om inget annat anges. Kontrollera att beloppen är hållbara.</p>
      <form
        key={kind}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const data = Object.fromEntries(fields.map((k) => [k, Math.round(Number(f.get(k)) * 100)]));
          const result = simplePlan.safeParse({ ...data, choice: kind });
          setError(!result.success);
          if (result.success) review(result.data);
        }}
      >
        {fields.map((k) => (
          <label key={k}>
            {questions[k]}
            <input
              name={k}
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={draft[k] === undefined ? "" : draft[k] / 100}
            />
          </label>
        ))}
        <button disabled={busy}>Granska planen</button>
      </form>
      {error && (
        <p role="alert">
          Kontrollera beloppen. Målet måste överstiga bufferten och minskningen får inte överstiga utgifterna.
        </p>
      )}
    </details>
  );
}
