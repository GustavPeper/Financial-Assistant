import test from "node:test";
import assert from "node:assert/strict";
import { ledger, profiles } from "../src/lib/demo.ts";
import { analyse } from "../src/lib/finance.ts";
import { draft, simpleDraft, simpleOutcome, storedPlan } from "../src/lib/plan.ts";
import { historicalFit, profileContext, opening } from "../src/lib/profile-context.ts";
import { modelTurn } from "../src/lib/ai/model-turn.ts";
import { conversations } from "../evals/profile-chat.ts";
import { meteredChat } from "../src/lib/ai/chat-budget.ts";

const contexts = profiles.map((profile) => profileContext(profile, analyse(ledger(profile.id))));
const input = {
  profile: "elin",
  language: "en",
  message: "Can I save 4000?",
  draft: {},
  recent: [],
  provider: "openai",
} as const;
const step = { language: "sv", text: "", question: "", goals: [], changes: [], action: "reply" };
const signal = new AbortController().signal;
test("all six profiles get independent dated evidence and coverage", () => {
  assert.equal(new Set(contexts.map(opening)).size, 6);
  for (const [index, p] of profiles.entries()) {
    const data = ledger(p.id).map((r) => ({ ...r, description: "DO NOT EXPOSE", merchant: "DO NOT EXPOSE" }));
    const c = profileContext(p, analyse(data));
    assert.doesNotMatch(JSON.stringify(c), /DO NOT EXPOSE|merchant|description/);
    const rows = data.filter(
      (r) => r.bookedOn.getUTCFullYear() === 2025 && r.kind !== "transfer" && r.kind !== "loan",
    );
    const balances = Array.from({ length: 12 }, (_, i) =>
      rows.filter((r) => r.bookedOn.getUTCMonth() === i).reduce((a, r) => a + r.amountOre, 0),
    );
    assert.equal(c.average, Math.round(balances.reduce((a, b) => a + b) / 12));
    assert.equal(c.profile.overview.deficitMonths, balances.filter((n) => n < 0).length);
    assert.deepEqual(
      c.profile.cashFlow.map((m) => m.remaining),
      balances,
    );
    assert.equal(c.profile.focus, profiles[index].focus);
    for (const final of [true, false]) {
      const cases = conversations(final).filter((r) => r.profile === p.id);
      assert.equal(cases.length, final ? 3 : 7);
      assert.ok(cases.every((c) => c.messages.length >= 2));
    }
  }
  const sparse = profileContext(
    profiles[0],
    analyse(ledger("sara").filter((r) => r.bookedOn.getUTCMonth() !== 5)),
  );
  assert.equal(sparse.profile.overview.observed, 11);
  assert.equal(sparse.profile.resilience.annualNet, null);
  assert.equal(sparse.profile.overview.savingsBalance, null);
});
test("history guides the opening prompt without turning into confirmed income", async () => {
  let turn = 0;
  const r = await modelTurn(
    { ...input, recent: [] },
    contexts[2],
    async ({ context }) => {
      const c = JSON.parse(context);
      assert.equal(c.profile.focus, "Frilansare");
      assert.equal(c.profile.deficitMonths, 6);
      assert.equal(c.draft.income, undefined);
      assert.doesNotMatch(context, /Amir|Noel|merchant|description/);
      if (!turn++)
        return {
          data: {
            ...step,
            action: "testMonthlySaving",
            changes: [{ field: "monthly", quote: "4000", value: "4000", operation: "set" }],
          },
        };
      return {
        data: {
          ...step,
          text: "Under {{history.year}} gick du minus i {{history.deficitMonths}}. Målet rymdes i {{fitMonths}}.",
        },
      };
    },
    signal,
  );
  assert.match(r.text, /2025.*6 månader.*månader/);
  assert.equal(r.evidence.fitMonths, historicalFit(contexts[2], 400000).fitMonths);
  assert.ok(r.evidence.flexibleTotal < r.evidence.fixedTotal);
  assert.equal(r.plan, undefined);
});
test("individual plans have separate inputs and hypothetical changes cannot be saved automatically", () => {
  const examples = [
    { strategy: "recovery", income: 3000000, expenses: 3100000, repayments: 50000, upcoming: 0, cut: 120000 },
    { strategy: "reserve", reserve: 200000, target: 450001, monthly: 125000 },
    { strategy: "flexible", monthly: 400000 },
  ];
  for (const [i, p] of examples.entries()) {
    const proposal = simpleDraft(draft.parse(p))!;
    assert.deepEqual(
      simpleOutcome(proposal),
      [{ afterCut: -30000 }, { monthsToGoal: 3 }, { ceiling: 400000 }][i],
    );
    assert.ok(storedPlan.safeParse(proposal).success);
    assert.equal(simpleDraft(draft.parse({ ...p, hypothetical: true })), undefined);
    assert.ok(!storedPlan.safeParse({ ...proposal, transcript: "private" }).success);
  }
  assert.equal(simpleDraft({ strategy: "reserve", reserve: 1000, target: 500, monthly: 1 }), undefined);
});
test("model can change topics without requesting a deposit or risk profile", async () => {
  const first = await modelTurn(
    { ...input, recent: [], message: "Keep travel. I need a recovery plan." },
    contexts[4],
    async () => ({
      data: {
        ...step,
        text: "Vi behåller resebudgeten.",
        question: "Vilken utgift skulle kunna ändras?",
        changes: [
          { quote: "Keep travel", value: "protectTravel", operation: "set", field: "constraint" },
          { quote: "recovery plan", value: "recovery", operation: "set", field: "strategy" },
        ],
      },
    }),
    signal,
  );
  const next = await modelTurn(
    { ...input, recent: [first.text], draft: first.draft },
    contexts[4],
    async ({ context }) => {
      assert.equal(JSON.parse(context).draft.constraint, "protectTravel");
      assert.equal(JSON.parse(context).missing, undefined);
      return { data: { ...step, text: "Vi kan titta på det också." } };
    },
    signal,
  );
  assert.equal(next.draft.strategy, "recovery");
  assert.ok(!next.fallback);
});
test("web chat rejects an unpriced model or absent cap before dispatch", async () => {
  let calls = 0;
  for (const [model, limit] of [
    ["unknown", 10],
    ["gpt-6.3-astra", NaN],
    ["gpt-6.3-astra", 0],
  ] as const) {
    const run = meteredChat({} as Parameters<typeof meteredChat>[0], model, limit, async () => {
      calls++;
      return { data: step };
    });
    await assert.rejects(run({ system: "", context: "" }, signal), /budget/);
  }
  assert.equal(calls, 0);
});
