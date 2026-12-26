# Phase 3.2 • 2026-12-26

The profile page should take a new saver from an uncertain bilingual message to a reviewed, replaceable home and ETF plan. Keep Conversation → turn and the existing planner evaluations independent. No products or market forecasts.

A. Capture the original wording, baseline and rubric in evals and docs.
B–C. Test reserve-first arithmetic and bounded assistant turns with npm test. Fall back locally on provider failure.
D–E. Exercise the profile page with npm run test:e2e. Apply the forward migration with npm run db:deploy on disposable PostgreSQL, seed twice and verify. Recreate only the disposable database on failure.
F. Run npm run check and offline evaluations. Keep held-out results separate and defer paid trials until explicitly funded.

## Implementation and verification

- [x] A. The existing eight-case Qwen3 4B run scored six labels and eight corrected outcomes. The misses were explain and subscriptions. The new development set includes the original English message verbatim. Keep the ten final fixtures out of training and routine regression commands.
- [x] B. The plan engine in `src/lib/plan.ts` takes integer öre and whole months. Expenses, repayments and upcoming monthly provisions are positive outflow magnitudes entered by the user. Historical borrowing is removed before averaging. A home balance and a reserve must be separately earmarked. Each month fills the reserve first, then contributes up to the ETF amount in B, then sends the remainder to housing. No ETF market value is projected.
- [x] C. `POST /api/assistant` accepts profile, provider, language, message, draft and up to six recent messages. The server loads the selected profile, computes historical aggregates and validates structured proposals. One tool selection per turn and one retry share a timeout of 60 seconds locally or 25 seconds hosted. The server checks missing inputs, supplies figures and controls financial wording. Local rules are the default. Ollama uses OLLAMA_MODEL or qwen3:4b. Hosted choices require AI_LIVE_ENABLED and the existing model and key settings. Use fictional information only.
- [x] D. On Amir, use the messages in `evals/assistant.ts` under journey. The example should yield 600,000 kr for housing in A, or 542,000 kr for housing and 58,000 kr in ETF contributions in B. Both end with 30,000 kr reserved. Moving the purchase three years earlier gives 84 months.
- [x] E. The save, read, replace and delete actions use a separate strict request shape. Only the user's confirmation sends a write. Replacements and deletions check version and confirmation time. A stale write returns 409. Reload before retrying. No transcript is stored. Apply the migration before using persistence. For browser tests set ASSISTANT_TEST_DATABASE to a seeded loopback PostgreSQL URL named financial_assistant_test_ followed by digits. The test removes Amir's test plan. Leave it unset for preview tests. The seed guard allows these local test names alongside the original local database.
- [ ] F. Run `npm run eval:assistant` for offline development, append `-- --final` for the reserved set or `-- --ollama --sample` for the first local journey. Remove --sample for the local suite. The runner reports elapsed time, first-attempt goal tags, fallback count and final draft assertions. These checks cover selected fields. They cannot establish general conversation quality.

## Review rubric

Use the same profile, messages and prompt version for every candidate. Score raw goal and context matches independently of repaired output. Require at least 90% on each. Recompute every financial claim and reject any unsupported figure, product claim, unauthorized write or profile leak. Count provider errors and check that all produce a useful fallback. Randomize anonymous transcripts for human review. Rate relevance, empathy, clarity and usefulness from 1 (misleading or unusable) through 3 (usable with guidance) to 5 (natural and independently actionable). Require a mean of at least 4. Record elapsed time and total reported cost per complete journey, leaving missing costs unknown.

Hosted comparison and blinded review remain open. Before a paid trial obtain explicit authorization and a hard budget, verify model identifiers, structured output support and pricing in official documentation, and add budget enforcement for those exact models. The assistant evaluation script currently permits only offline and local runs.

## Results on 2026-12-26

`npm run check` passed lint, strict typing, 68 tests and the build. The offline analysis and guided planner passed 14/14 and 8/8. All 20 development and 10 reserved assistant conversations met their selected final draft assertions. Two seed and verification cycles produced six profiles and 10,092 matching transactions each. All nine browser tests passed in preview and on the disposable database. Two earlier database runs timed out in the existing mobile report check. The final run passed unchanged. Graphify confirmed respond → comparePlans. SQL extraction was unavailable, so the migration was checked on PostgreSQL.

The local model did not pass. With 25 seconds per turn, all eleven turns used fallback. A separate longer opening probe recognized saving, housing and investing in 34 seconds but requested simulation prematurely. With a 60-second limit the sample took 660,861 ms. First attempts collectively emitted all five goal tags but every turn fell back. The runner counts fallback without distinguishing validation from transport failure. Record those causes separately before selecting a model. No paid calls were made. Current model wording is limited to a validated social opening. The application supplies the financial explanations and follow-up questions.
