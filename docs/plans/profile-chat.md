# Phase 3.4 • 2026-12-28

A saver should be able to ask about their own fictional profile and leave with a feasible next step. No product search or banking. Graphify confirmed respond → modelTurn. The old overview exposed only an average and all conversation evaluations used Amir.

- A–C. Derive a dated, typed context from analyse. Give the profile page a local opening and the model access to detailed aggregates. Test with all six ledgers.
- D. Extend the plan JSON contract, support independent plans and temporary scenarios, preserve explicit confirmation and isolation.
- E. Reserve hosted chat spend before each request. Migrate and seed twice on a disposable local database. Block hosted calls when the budget is unavailable.
- F. Evaluate seven development and three reserved conversations per profile. Run npm run check and npm run test:e2e. Require explicit permission, credentials and a cap before live hosted tests. Keep guided mode available on failure.

## Status on 2026-12-28

A through D implemented. E has metering and provider integration. F has offline verification. Live hosted activation and evaluation, blinded review and model selection remain open. No hosted credentials were configured and no paid calls were made. A local Qwen3 4B question about Elin timed out at 60 seconds, again with two CPU threads, and at 160 seconds in a separate diagnostic. Do not treat the scripted probes as live quality scores.

npm run check passed lint, strict typing, 79 tests and the build. npm run test:e2e -- --workers=1 passed all 12 on disposable PostgreSQL after guarding the mobile analysis button during hydration. Offline analysis passed 14 cases, guided planning eight and profile evidence probes 42 development and 18 reserved cases. The disposable database matched all 10,092 transactions twice and passed concurrent budget verification. Both outstanding forward migrations were applied to the regular local demo database without reseeding. Graphify confirmed profileContext → getFinancialOverview. Its SQL parser was missing so SQL was verified directly on PostgreSQL.

## What changed

The page and chat API use the same local ledger analysis. Opening a profile costs no model calls. Each turn starts with the fictional focus, observed 2025 months, mean income and expenses, borrowing and deficit counts, historical average excluding borrowing, and a separate savings balance. An incomplete ledger suppresses the balance. Historical observations never prefill the user's current circumstances.

The model can request income ranges, repayment and borrowing totals, fixed and recurring amounts, spending categories, annual changes, unusual months, month-by-month net cash and the sum of shortfalls. Only allowlisted category names are shared. Dates, month counts and amounts have separate rendering rules. Amounts are integer öre, expenses are positive outflow magnitudes. Historical fit compares the target with each observed month after repayments and before loan proceeds. Flexible savings use the lesser of the cap and positive cash left each month. This replay is illustrative.

The existing plan API accepts independent choices alongside A and B. Flexible stores a ceiling, reserve stores starting amount, target and contribution, recovery stores the current monthly budget and a proposed expense reduction. A remaining deficit is displayed explicitly. A hypothetical draft has a return control. Users review and confirm writes, and version checks still prevent stale changes. The model cannot write plans. Unconfirmed drafts and recent messages stay in the current profile session.

## Hosted chat

Start local PostgreSQL with npm run db:start and apply the forward migration using npm run db:deploy. Keep AI_LIVE_ENABLED false for normal work. To opt in to hosted chat set server variables AI_LIVE_ENABLED=true, ASSISTANT_CHAT_MONTHLY_USD to a positive dollar cap and the matching provider key and model from [the provider guide](model-led.md). Restart Next.js. The cap applies to hosted /api/assistant calls across all profiles and providers in the current database, by UTC month. The older analysis and planner endpoints and the evaluation CLI have separate controls.

Every call including retries reserves estimated microdollars with an atomic database update. Requests have a 48,000-byte payload limit and 1,200 output tokens. The conservative 65,536 input token allowance includes framing. Upfront holds are $1.120576 for gpt-6.3-astra and $0.420216 for claude-sonnet-4-6. Unknown usage keeps the hold. Reported usage releases unused funds. Unpriced models and insufficient budgets block dispatch. This local estimate depends on standard pricing and is not an account billing limit. Verify prices against [OpenAI](https://developers.openai.com/api/docs/models/gpt-6.3-astra) and [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) before paid tests.

## Evaluation

npm run eval:assistant checks 42 development dialogues. Append -- --final for 18 reserved ones, three per profile. Offline probes script the relevant tools and check rendering. The original guided journey remains a regression check. No offline score measures language understanding. Live flags from the provider guide run actual model responses. The evaluator measures references, retained draft fields, raw goals, corrections, failures, latency and reported usage. Compare blinded responses against the [rubric](assistant.md). Require all profiles represented, at least 90% grounding and retention, no numerical errors or unsafe actions, average quality of four out of five, below 5% failed turns and median below eight seconds.

Use the isolated local database setup in [Phase 3.2](assistant.md) for seed verification and browser checks. The browser suite changes test plans for Amir and Eva. Run npx tsx prisma/verify-chat-budget.ts only against that disposable database to exercise concurrency with a simulated provider.
