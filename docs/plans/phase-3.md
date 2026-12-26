# Phase 3 · Conversational planning

## 2026-12-26 · Swedish follow-ups
Graphify confirmed POST → converse. Check model labels separately from the rendered outcome with fixed Amir and Noel examples. Keep evaluation offline by default. A separate local run may use the installed Ollama model only.
- [x] Reproduced the extension and contribution errors with correct fixture labels (6/8 outcomes). The local Qwen3 4B baseline matched 2/8 labels and 4/8 planner outcomes.
- [x] Added relative horizons, monthly contribution questions and explicit category checks. After prompt and planner changes the same local cases matched 6/8 labels and 8/8 outcomes. The live command exited 1 because Qwen chose spending for a weak-month question and Utemat for streaming. Explicit wording and ledger checks protected the results. This is a development set, not a held-out estimate.
- [x] Documented both commands in docs/evaluations.md. Offline planner cases passed 8/8. npm.cmd run check passed including 44 tests and production build. All eight browser tests passed after manually stopping the test server during teardown.

Next step: add unseen paraphrases before further prompt tuning. Include mixed categories and unrecognized expenses, and compare the same set across locally installed models if available.

## Expansion · Contextual planning
2026-12-25 · Graphify POST → interpret and turn → scenario. A single intent and the stage lose the previous buffer and cannot explain trade-offs. Keep a bounded, profile-local summary. Use the existing provider adapters to compose ordered explanations from verified facts. No raw history, model-authored amounts, product choices or persistent state.
- [x] Proved multi-topic answers, revisions, incomplete records and grounding with offline tests. `npm.cmd run check` passed including 41 tests and production build. `npm.cmd run eval` passed 14/14 mock cases.
- [x] Connected structured responses and contextual follow-ups to the Swedish planner. Added guided cancellation and separate example state. Confirmation still belongs to the user.
- [x] All eight Playwright tests passed against the existing local development server. A mobile report timed out during concurrent local inference and passed when rerun separately.

Live observation · Local Qwen3 4B returned a valid outline for the reported Swedish question through the browser. The preview compared 24 with 36 months, preserved the goal and included spending, saving, buffer and ETF boundaries. An early request timed out. An unconstrained list produced repeated topics. Limiting the model to two choices improved focus, but it still classified a shorter horizon as risk in a direct trial. Always compare explicit periods in code. The provider chooses explanations and follow-ups, with Swedish sentences rendered from the evidence registry. No full transcript or arbitrary generated financial prose. The recovery path retains category classification. A broad quality comparison across models remains open.

## Follow-up · Budget questions after a result
- [x] Reproduced the duplicate three-year hint with an intercepted uncertain reply. Graphify confirms turn → explain → scenario.
- [x] Preview the confirmed goal over a requested period using 2025 income and net balances. Keep the original goal intact. Let the user test an additional buffer shortfall. No product advice or model calls.
- [x] 38 Node tests and 3 planner Playwright tests passed on the existing local server. Replayed the reported question with Ollama selected and verified that budget previews bypass classification. Lint and type checks passed.

## Outcome
Turn a selected household's analysis into a Swedish conversation about a goal. Help people see the effect of changes without promising affordability, projecting returns or recommending products. Keep the existing overview usable without opening a conversation.

## Starting point and decisions
2026-12-25 · Graphify confirms POST → run → grounded. The existing source and analyse functions supply profile-specific historical data. Phase 2 offers a report and a single static next step. Keep money in integer öre, durations in months, and calculations independent of text generation. No paid calls, external data, or deployment.

## Milestones
- [x] Inspect source, graph and six fixtures. Consult on model scope, persistence and UX.
- [x] 2026-12-25 · Scenario tests compare all six households against signed postings excluding loans. Gross loan proceeds are tracked separately so principal still counts.
- [x] 2026-12-25 · Guided Swedish draft, confirmation, corrections and reset. Provisional inline UI and transient state. See ../conversational-planning.md.
- [x] 2026-12-25 · npm.cmd run check passed including 27 tests and production build. Offline Phase 2 matrix passed 56/56. Graphify confirmed turn → explain → scenario.

## Acceptance and handoff
2026-12-25 · Follow-up confirmed. Use Ollama locally and opt-in hosted OpenAI and Anthropic for Swedish intent extraction. Keep the guided route independent. Add adjustable monthly spending reductions for Noel using complete deficit years, user confirmation and a follow-up routine. Test all transports with intercepted responses and verify mobile switching. No real paid requests.

Amir can now try 60,000 kr over 24 months with zero earmarked savings. The 2,500 kr monthly payment fits 10 of 12 historical months. At 36 months it becomes 1,666.67 kr.

- [x] 2026-12-25 · Added the recovery conversation and optional provider classification. Noel can propose individual cuts or request a split with an extra cushion. The model receives only the current text and stage. The app supplies all figures. No migration needed.
- [x] 2026-12-25 · Lint, typecheck, 36 unit/integration tests, production build and 56 offline evaluation runs passed. OneDrive EPERM required moving stale generated .next/static to .tools/phase3-static-backup. All six Chromium scenarios passed in process after matching the existing Swedish currency formatter. Intercepted production POST accepted local inference and rejected cross-origin and disabled hosted requests. Graphify confirmed Conversation → recover and interpret → sdk.
- [x] Installed Ollama and verified qwen3:4b in the local model list.
- [x] Extended the local checks to eight savings and recovery cases on 2026-12-26. Hosted tests used intercepted HTTP only.
