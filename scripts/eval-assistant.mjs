import { evaluationBudget } from "../src/lib/ai/assistant-budget.ts";
import { conversations } from "../evals/profile-chat.ts";
import { respond, request } from "../src/lib/assistant.ts";
import { assistantProvider } from "../src/lib/ai/assistant-provider.ts";
import { profileContext } from "../src/lib/profile-context.ts";
import { analyse } from "../src/lib/finance.ts";
import { ledger, profiles } from "../src/lib/demo.ts";
const flags = process.argv.slice(2);
if (flags.some((x) => !["--final", "--ollama", "--sample", "--openai", "--anthropic", "--paid"].includes(x)))
  throw Error("Unknown option");
const cases = conversations(flags.includes("--final"));
if (flags.includes("--sample") && !flags.includes("--final"))
  cases.sort((a, b) => b.messages.length - a.messages.length);
const candidates = ["ollama", "openai", "anthropic"].filter((p) => flags.includes("--" + p));
if (candidates.length > 1) throw Error("Choose one provider");
if (flags.includes("--sample")) cases.splice(1);
const provider = candidates[0] ?? "offline";
const hosted = provider === "openai" || provider === "anthropic";
if (hosted && (!flags.includes("--paid") || process.env.AI_LIVE_ENABLED !== "true"))
  throw Error("Explicit paid run required");
const model = process.env[provider.toUpperCase() + "_MODEL"] ?? (provider === "ollama" ? "qwen3:4b" : "");
if (hosted && model !== (provider === "openai" ? "gpt-6.3-astra" : "claude-sonnet-4-6"))
  throw Error("Unpriced candidate");
const budget = hosted ? evaluationBudget(model, Number(process.env.ASSISTANT_EVAL_USD)) : null;
const generate = provider === "offline" ? undefined : assistantProvider(provider, process.env);
const measured = budget ? budget.wrap(generate) : generate;
const latencies = [];
let failedTurns = 0,
  unrepaired = 0;
console.log("assistant-v3.4", provider, model);
let completed = 0,
  passed = 0,
  grounded = 0,
  retained = 0,
  firstPass = 0;
const successes = new Set();
for (const [id, { profile, messages, key, expected }] of cases.entries()) {
  const demo = profiles.find((p) => p.id === profile);
  const overview = profileContext(demo, analyse(ledger(profile)));
  const references = new Set();
  let errorsSeen = false;
  let draft = {},
    language = "sv",
    recent = [],
    fallbacks = 0;
  const raw = new Set(),
    start = Date.now();
  for (const message of messages) {
    const input = request.parse({ profile, provider, message, language, recent, draft });
    // Offline probes exercise tool dispatch and reference rendering only.
    const action = key.startsWith("spending.")
      ? "spendingAnalysis"
      : key.startsWith("resilience.")
        ? "resilience"
        : key === "fitMonths"
          ? "testMonthlySaving"
          : key.startsWith("history.")
            ? "reply"
            : "incomeAnalysis";
    const probe = async ({ context }) => {
      const state = JSON.parse(context);
      const tool = state.results.length ? "reply" : action;
      return {
        data: {
          action: tool,
          language: "sv",
          goals: [],
          changes: [],
          text: "{{" + (key === "spending.categories" ? key + ".0.monthly" : key) + "}}",
          question: "",
        },
      };
    };
    if (!measured && key === "fitMonths") input.draft.monthly = expected.monthly;
    const reply = await respond(
      input,
      overview,
      measured ?? (key === "difference" ? undefined : probe),
      AbortSignal.timeout(provider === "ollama" ? 60000 : 25000),
    );
    if (reply.trace) {
      const { firstGoals, errors, elapsedMs, actions } = reply.trace;
      for (const goal of firstGoals) raw.add(goal);
      latencies.push(elapsedMs);
      if (!errors.length) unrepaired++;
      if (errors.length) errorsSeen = true;
      for (const field of reply.trace.references) references.add(field);
      if (measured) console.log({ actions, errors, elapsedMs, firstGoals, refs: reply.trace.references });
      if (errors.includes("budget")) throw Error("Evaluation budget reached");
    }
    if (reply.comparison) references.add("difference");
    if (reply.fallback) {
      fallbacks++;
      failedTurns++;
      break;
    }
    draft = reply.draft;
    language = reply.language;
    recent = [...recent, message, reply.text.slice(0, 1200)].slice(-6);
  }
  const missed =
    measured || key === "difference" ? Object.keys(expected).filter((k) => expected[k] !== draft[k]) : [];
  const relevant = [...references].some((ref) => ref === key || ref.startsWith(key + "."));
  const rawMisses = measured
    ? Object.keys(expected).filter((k) => expected[k] === true && k !== "hypothetical" && !raw.has(k))
    : [];
  completed++;
  if (!fallbacks && relevant) grounded++;
  if (!fallbacks && !missed.length) retained++;
  if (!fallbacks && !errorsSeen && !rawMisses.length && !missed.length && relevant) firstPass++;
  if (!missed.length && !fallbacks && relevant) {
    passed++;
    successes.add(profile);
  } else console.log({ id, profile, missed, rawMisses, relevant, fallbacks, ms: Date.now() - start });
}
console.log(
  measured ? "Model conversations" : "Offline evidence probes only",
  passed,
  "/",
  completed,
  "profiles",
  successes.size,
);
if (!measured) {
  if (passed !== completed) process.exitCode = 1;
} else {
  latencies.sort((a, b) => a - b);
  const medianMs =
    (latencies[Math.floor((latencies.length - 1) / 2)] + latencies[Math.floor(latencies.length / 2)]) / 2;
  console.log({
    medianMs,
    turns: latencies.length,
    unrepaired,
    firstPass,
    grounded,
    retained,
    failedTurns,
    costUSD: budget?.cost() ?? null,
  });
  if (
    medianMs >= 8000 ||
    failedTurns / latencies.length >= 0.05 ||
    grounded / completed < 0.9 ||
    retained / completed < 0.9 ||
    successes.size < new Set(cases.map((c) => c.profile)).size
  )
    process.exitCode = 1;
}
