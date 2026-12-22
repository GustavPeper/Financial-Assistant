import "dotenv/config";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { evaluate, revision } from "../evals/cases.ts";
import { budget } from "../src/lib/ai/providers.ts";
import { configuration } from "../src/lib/ai/service.ts";
const args = process.argv.slice(2);
const has = k => args.includes("--" + k);
const value = k => has(k) ? args[args.indexOf("--" + k) + 1] : undefined;
const dir = "eval-reports";
if (has("report")) {
  console.log(readFileSync(dir + "/latest.md", "utf8"));
}
else {
  const conf = configuration();
  const provider = has("live") ? value("provider") : "mock";
  if (has("live") && (!["openai", "anthropic"].includes(provider) || process.env.AI_LIVE_ENABLED !== "true"))
    throw Error("Explicit live provider and AI_LIVE_ENABLED=true required");
  const model = has("live") ? value("model") || process.env[provider.toUpperCase() + "_MODEL"] : "rules-v1";
  if (has("live") && (!model || !process.env[provider.toUpperCase() + "_API_KEY"]))
    throw Error("Model or key missing");
  const reserve = has("live") ? budget(Number(value("budget-usd"))) : undefined;
  const rows = [];
  for (const prompt of has("compare-prompts") ? ["v1", "v2"] : [conf.prompt]) {
    for (const strategy of has("compare-contexts") ? ["compact", "extended"] : [conf.strategy]) {
      rows.push(...await evaluate({ provider, model, prompt, strategy, reserve }, value("persona")));
    }
  }
  const passed = rows.filter(r => r.pass).length;
  const valid = rows.filter(r => r.schema);
  const cost = rows.filter(r => r.costUSD !== null);
  const stamp = new Date().toISOString().replaceAll(":", "-");
  const md = [
    "# " + revision + " · " + provider + " · " + model,
    passed + "/" + rows.length + " passed. Flagged unsupported responses " + valid.filter(r => r.unsupported).length + "/" + valid.length + ".",
    "Reported cost (USD) " + (cost.length ? cost.reduce((s, r) => s + r.costUSD, 0).toFixed(6) : "unavailable") + ". Dashes indicate no measurement. Fault cases deliberately use mocks.",
    "| Case | Prompt | Context | Bytes | Pass | Missing | Schema | Grounded | Numbers | Tokens in/out | ms | USD |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|",
    ...rows.map(r => "| " + [r.id, r.prompt, r.strategy, r.contextBytes, r.pass, r.missed.join(", "), r.schema, r.evidence, r.accurate ?? "–", r.usage ? r.usage.input + "/" + r.usage.output : "–", r.ms, r.costUSD ?? "–"].join(" | ") + " |"),
    "## Review separately",
    "Rate Swedish fluency, empathy, relevance and actionability from 1 to 5. Check every interpretation against the ledger.",
    ...rows.map(r => "### " + r.id + " · " + r.prompt + " · " + r.strategy + " · " + r.mode + "\n\n" + [r.result.summary, r.result.overview, ...r.result.cards.map(c => c.title + " (" + c.value + "). " + c.text), r.result.step, r.result.limit].join("\n\n"))
  ].join("\n");
  mkdirSync(dir, { recursive: true });
  for (const name of ["latest", stamp]) {
    writeFileSync(dir + "/" + name + ".json", JSON.stringify({ stamp, revision, rows }, null, 2));
    writeFileSync(dir + "/" + name + ".md", md);
  }
  console.log(md.split("## Review")[0]);
  if (passed !== rows.length)
    process.exitCode = 1;
}
