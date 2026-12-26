import { evaluationBudget } from "../src/lib/ai/assistant-budget.ts";
import { development } from "../evals/assistant.ts";
import { respond, request } from "../src/lib/assistant.ts";
import { assistantProvider } from "../src/lib/ai/assistant-provider.ts";
import { getFinancialOverview } from "../src/lib/plan.ts";
import { analyse } from "../src/lib/finance.ts";
import { ledger } from "../src/lib/demo.ts";
const flags = process.argv.slice(2);
if (flags.some((x) => !["--final", "--ollama", "--sample", "--openai", "--anthropic", "--paid"].includes(x)))
  throw Error("Unknown option");
const cases = flags.includes("--final")
  ? (await import("../evals/assistant-heldout.ts")).heldout
  : development;
const candidates = ["ollama", "openai", "anthropic"].filter((p) => flags.includes("--" + p));
if (candidates.length > 1) throw Error("Choose one provider");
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
console.log("assistant-v3.3", provider, model);
const overview = getFinancialOverview(analyse(ledger("amir")).months);
let completed = 0,
  passed = 0;
for (const [id, [category, messages, expected]] of cases.entries()) {
  let draft = {},
    language = "sv",
    recent = [],
    fallbacks = 0;
  const raw = new Set(),
    start = Date.now();
  for (const message of messages) {
    const input = request.parse({ profile: "amir", provider, message, language, recent, draft });
    const reply = await respond(
      input,
      overview,
      measured,
      AbortSignal.timeout(provider === "ollama" ? 60000 : 25000),
    );
    if (reply.trace) {
      const { firstGoals, errors, elapsedMs, actions } = reply.trace;
      for (const goal of firstGoals) raw.add(goal);
      latencies.push(elapsedMs);
      if (!errors.length) unrepaired++;
      console.log({ actions, errors, elapsedMs, firstGoals });
      if (errors.includes("budget")) throw Error("Evaluation budget reached");
    }
    if (reply.fallback) {
      fallbacks++;
      failedTurns++;
      break;
    }
    draft = reply.draft;
    language = reply.language;
    recent = [...recent, message, reply.text.slice(0, 1200)].slice(-6);
  }
  const missed = Object.keys(expected).filter((k) => expected[k] !== draft[k]);
  const rawMisses =
    provider === "offline" ? null : Object.keys(expected).filter((k) => expected[k] === true && !raw.has(k));
  completed++;
  if (!missed.length && !fallbacks) passed++;
  console.log({
    id,
    category,
    provider,
    rawGoals: [...raw],
    rawMisses,
    fallbacks,
    missed,
    ms: Date.now() - start,
  });
  if (missed.length || fallbacks) process.exitCode = 1;
  if (flags.includes("--sample")) break;
}
console.log("Final draft assertions passed", passed, "/", completed);
if (latencies.length) {
  latencies.sort((a, b) => a - b);
  const medianMs =
    (latencies[Math.floor((latencies.length - 1) / 2)] + latencies[Math.floor(latencies.length / 2)]) / 2;
  console.log({
    medianMs,
    turns: latencies.length,
    unrepaired,
    failedTurns,
    costUSD: budget?.cost() ?? null,
  });
  if (medianMs >= 8000 || failedTurns / latencies.length >= 0.05) process.exitCode = 1;
}
