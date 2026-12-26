# Evaluating financial explanations

Run from the repository root with Node 24 and installed dependencies.

## Swedish planner follow-ups

`npm.cmd run eval:planner` runs eight fictional cases offline with expected interpretations. It exercises planner logic separately from the report evaluation below. Amir has a 60,000 kr target over 24 months and a 12,000 kr buffer shortfall. Each question starts from that example. Noel starts with no spending cuts.

`npm.cmd run eval:planner -- --ollama` is a separate, optional run against the local Ollama service. It uses the process variable `OLLAMA_MODEL` or defaults to `qwen3:4b`. It never chooses a hosted provider. Compare runs with the same cases and model setup. A first request may include model loading time.

- A label matches when the model selects the expected recovery intent or returns a discussion including the expected topic.
- An outcome passes when the resulting planner text contains the expected figure or explanation and preserves the savings goal, or the intended category changes by the expected amount without confirmation.
- A mismatch in either score or a transport error produces a nonzero exit code. The small set measures these examples only. Use browser tests for routing, cancellation and profile switching.

## Analysis reports

```powershell
npm.cmd run eval
npm.cmd run eval -- --persona noel
npm.cmd run eval -- --compare-prompts --compare-contexts
npm.cmd run eval:report
```

Open eval-reports/latest.md for per-case scores and Swedish text. The matching JSON includes run configuration, fixture revision, missed findings, attempted calls, usage and errors. Timestamped copies allow comparisons across runs. Keep these local. No prompts, keys or raw ledgers belong in evaluation reports.

## What success measures

The golden cases in evals/cases.ts specify independent annual cash totals and expected finding IDs for each persona. Review those values against signed ledger sums when changing a fixture. Bump the revision consciously. Never regenerate expected values from the analysis under test.

| Case | Expected observation |
|---|---|
| Sara | Borrowed CSN funds and variable non-loan income |
| Amir | Stable pay and rising costs |
| Elin | Variable income and months with deficits |
| Liv och Max | Principal payments and rising costs |
| Noel | Negative cash flow and high discretionary spending |
| Eva | Consistent positive balance and steady income |

Eight additional cases cover missing months, no records, no income, a large shock, transfer removal, attempted instruction injection, invalid output and timeout. Fault cases use local doubles even in live mode.

- Pass requires evidence and shape checks, all required observations, correct mode and exact net and displayed average when a golden amount exists. Missing expected observations measure recall. A dash means not assessed.
- A deliberate refusal to analyze empty records passes. Timeout and invalid cases pass only on the expected fallback and error. Schema and evidence are false where no valid analysis was produced.
- The unsupported response fraction counts schema-valid replies rejected by evidence rules. This is a proxy. Subtle falsehoods can pass. Absence of flagged failures cannot establish factual accuracy.
- Measure context bytes separately from billed tokens. Mock latency is local execution time. Mock reports cannot rank real providers or measure the influence of a prompt on a model.

## Human review

Hide provider names. Shuffle reports for the same persona. Score Swedish fluency, empathy, relevance and usefulness separately from 1 to 5. A 1 is misleading, unnatural or generic. A 3 is accurate but needs explanation. A 5 is idiomatic, specific and usable immediately. Verify every implied cause. Record scenario, reviewer, comment and evidence ID, then convert repeatable mistakes into regression fixtures.

## Live comparison controls

No live calls are part of setup or verification. Only after explicit authorization, configure the selected key and AI_LIVE_ENABLED=true in the shell or .env, then supply all of --live, --provider, --model and --budget-usd with a positive USD amount to the eval command. Compare one variable at a time using identical cases. The CLI loads .env, not .env.local. Keep ordinary tests offline.

The service reserves the full supported context allowance plus output ceiling before each attempt. Reservations stay consumed after errors and retries. An unknown price or insufficient budget prevents dispatch. This intentionally overestimates typical small requests. The budget applies to one CLI invocation, not the web app. Never treat it as provider-side billing enforcement.

Standard text USD per million tokens, reviewed 2026-12-22 in [OpenAI's model reference](https://developers.openai.com/api/docs/models/gpt-5-mini) and [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing).

| Model | Input | Cached read | Output | Reserved input tokens |
|---|---:|---:|---:|---:|
| gpt-5-mini | 0.25 | 0.025 | 2 | 400000 |
| claude-haiku-4-5 | 1 | 0.10 | 5 | 200000 |

Estimated cost equals uncached input, cached read and output tokens multiplied by the applicable rates and divided by one million. No optional tools, cache writes or premium tiers are requested. Unknown usage stays null. Totals cover reported usage only. Recheck rates and supported model IDs before enabling a paid run.
