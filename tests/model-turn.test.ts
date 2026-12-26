import test from "node:test";
import assert from "node:assert/strict";
import { respond, request } from "../src/lib/assistant.ts";
import { modelTurn } from "../src/lib/ai/model-turn.ts";
import { assistantProvider } from "../src/lib/ai/assistant-provider.ts";
import { evaluationBudget } from "../src/lib/ai/assistant-budget.ts";
import { journey, original } from "../evals/assistant.ts";
import type { Draft } from "../src/lib/plan.ts";

const history = { observed: 12, average: -15000 };
const input = request.parse({
  profile: "amir",
  provider: "openai",
  language: "en",
  message: original,
  draft: {},
  recent: [],
});
const reply = {
  action: "reply",
  text: "Congratulations on your new position!",
  question: "How much do you take home after tax?",
  language: "en",
  goals: [],
  changes: [],
};
const change = (field: string, value: string, quote = value, operation = "set") => ({
  field,
  value,
  quote,
  operation,
});
const opening = {
  ...reply,
  goals: ["housing", "saving", "investing", "job", "tentative"],
  changes: [change("months", "10", "10 years")],
};

test("model runs the original journey through tools and revises without guided extraction", async () => {
  let draft: Draft = {};
  const steps = [
    opening,
    { ...reply, changes: [change("income", "30000"), change("expenses", "18000")] },
    {
      ...reply,
      action: "calculateMonthlyCapacity",
      changes: [change("repayments", "1000"), change("upcoming", "500")],
    },
    { ...reply, changes: [change("reserve", "10000"), change("home", "20000")] },
    {
      ...reply,
      action: "calculateEmergencyReserve",
      changes: [change("target", "30000"), change("monthly", "5000")],
    },
    { ...reply, changes: [change("deposit", "null", journey[5])] },
    { ...reply, changes: [change("experience", "new", journey[6])] },
    { ...reply, changes: [change("access", "later", journey[7])] },
    { ...reply, changes: [change("risk", "cautious", journey[8])] },
    { ...reply, action: "illustrateETF" },
    { ...reply, action: "comparePlans", changes: [change("etf", "", "Yes", "acceptExample")] },
    { ...reply, action: "comparePlans", changes: [change("months", "three", "three years", "decrease")] },
  ];
  for (const [i, message] of [...journey, "Let's bring it forward three years"].entries()) {
    let calls = 0;
    const answer = await respond({ ...input, message, draft }, history, async ({ context }) => {
      const c = JSON.parse(context);
      if (!calls++) return { data: steps[i] };
      assert.equal(c.results.length, 1);
      return {
        data: {
          ...reply,
          text: i >= 10 ? "You could set aside {{A.home}} for the home." : "Let's look at the next step.",
        },
      };
    });
    assert.equal(answer.fallback, false);
    if (i === 0) assert.equal(answer.text, reply.text + " " + reply.question);
    if (i === 2) assert.equal(answer.evidence.capacity, 1050000);
    if (i === 10) {
      assert.equal(answer.comparison?.B.invested, 5800000);
      assert.match(answer.text, /600,000 kr/);
    }
    draft = answer.draft;
  }
  assert.equal(draft.months, 84);
});
test("no guided completion on invalid evidence, timeout, privacy or tool failure", async () => {
  for (const [bad, reason] of [
    [{ unknown: true }, "schema"],
    [{ text: "Try 500 kr" }, "evidence"],
    [{ text: "{{unknown}}" }, "evidence"],
    [{ text: "Guaranteed returns" }, "evidence"],
    [{ action: "comparePlans" }, "tool"],
  ] as const) {
    const a = await modelTurn(
      input,
      history,
      async () => ({ data: { ...opening, ...bad } }),
      new AbortController().signal,
    );
    assert.deepEqual(a.trace.errors, [reason, reason]);
    assert.deepEqual(a.draft, {});
    assert.equal(a.text, "");
  }
  const timed = await modelTurn(input, history, async () => ({ data: reply }), AbortSignal.abort());
  assert.deepEqual(timed.trace.errors, ["timeout"]);
  const privateTurn = await modelTurn(
    { ...input, message: "password" },
    history,
    async () => ({ data: reply }),
    new AbortController().signal,
  );
  assert.equal(privateTurn.trace.attempts, 0);
  const loop = await modelTurn(
    input,
    history,
    async () => ({ data: { ...reply, action: "getFinancialOverview" } }),
    new AbortController().signal,
  );
  assert.equal(loop.trace.rounds, 3);
  assert.ok(loop.fallback);
});
test("one repair preserves successful tool results and resolves Swedish evidence", async () => {
  let n = 0;
  const r = await modelTurn(
    input,
    history,
    async () => ({
      data: [
        { ...opening, action: "getFinancialOverview" },
        { ...reply, text: "999 kr" },
        { ...reply, language: "sv", text: "I snitt var det {{average}} kvar.", question: "Vad har ändrats?" },
      ][n++],
    }),
    new AbortController().signal,
  );
  assert.deepEqual(r.trace.errors, ["evidence"]);
  assert.match(r.text, /150 kr/);
  assert.equal(r.draft.months, 120);
});
test("budget reserves before every call and retains uncertain charges", async () => {
  const cap = evaluationBudget("gpt-6.3-astra", 18);
  let dispatched = 0;
  const call = cap.wrap(async () => {
    dispatched++;
    throw Error("transport");
  });
  const args = [{ system: "", context: "" }, new AbortController().signal] as const;
  await assert.rejects(call(...args), /transport/);
  await assert.rejects(call(...args), /budget/);
  assert.equal(dispatched, 1);
  assert.equal(cap.cost(), null);
});
for (const provider of ["openai", "anthropic", "ollama"] as const)
  test(provider + " intercepted assistant contract", async () => {
    const text = JSON.stringify(opening);
    const prefix = provider.toUpperCase();
    const generate = assistantProvider(
      provider,
      {
        AI_LIVE_ENABLED: "true",
        [prefix + "_MODEL"]:
          provider === "openai"
            ? "gpt-6.3-astra"
            : provider === "anthropic"
              ? "claude-sonnet-4-6"
              : "qwen3:4b",
        [prefix + "_API_KEY"]: "test-only",
      },
      async (_, init) => {
        assert.doesNotMatch(String(init?.body), /merchant|transactions|password/);
        return Response.json(
          provider === "ollama"
            ? { done: true, message: { content: text } }
            : provider === "openai"
              ? {
                  status: "completed",
                  output: [{ type: "message", content: [{ type: "output_text", text, annotations: [] }] }],
                }
              : {
                  type: "message",
                  usage: { input_tokens: 120, output_tokens: 80 },
                  stop_reason: "end_turn",
                  content: [{ type: "text", text }],
                },
        );
      },
    );
    const result = await modelTurn(
      { ...input, provider, recent: ["password"] },
      history,
      generate,
      new AbortController().signal,
    );
    assert.equal(result.fallback, false, JSON.stringify(result.trace));
    assert.equal(result.draft.months, 120);
  });
