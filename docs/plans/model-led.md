# Phase 3.3 • 2026-12-26

Replace the social-opening contract with model-written replies and tool rounds. Graphify confirms assistantProvider → sdk and respond → comparePlans. Retain the independent guided journey.

1. Gate paid evaluations and record sanitized failures and usage.
2. Stage model changes, resolve evidence and only commit successful turns. Preserve the plan API.
3. Exercise failure recovery in Playwright and model-led journeys with mocked transports. Run npm run check and offline evaluations.
4. Defer paid comparisons until credentials, budget and authorization are available. On failure retain the draft and retry or choose guided mode.

## Verification on 2026-12-26

The first three steps are implemented. npm run check passed lint, strict typing, 74 tests and production build. npm run test:e2e -- --workers=1 passed all ten on rerun after an existing mobile report timed out during concurrent checks. Offline analysis passed 14 cases, guided planning eight and local rules 20 development plus ten reserved conversations. The scripted model journey and intercepted provider contracts passed. A real qwen3:4b opening timed out at 60,080 ms with no tool actions or draft changes. Hosted comparison, live quality thresholds and blinded review remain open. No paid calls made.

## Running the assistant

The local rules option uses the previous offline journey. Selecting Ollama uses the local chat endpoint. The web app defaults to OpenAI when enabled and configured, then Anthropic, then offline. Keep AI_LIVE_ENABLED false for normal checks. To enable hosted chat explicitly, configure AI_LIVE_ENABLED=true with OPENAI_MODEL and OPENAI_API_KEY or ANTHROPIC_MODEL and ANTHROPIC_API_KEY in server environment variables. Restart Next.js. The web chat can incur charges per message and has no evaluation budget. Never put keys in browser code or messages. Use fictional data only.

The conversation endpoint keeps the draft and six recent messages in the browser. Each AI call receives the current user text, recent exchanges, draft, missing terms and results of requested tools. The overview tool supplies only the borrowing-adjusted historical average. One turn accepts at most three tool rounds, one final response and one shared repair under the original timeout. A failure returns fallback=true with a sanitized cause, discards staged edits and leaves the original message available for retry. The local rules path requires explicit selection after a failure. No model action persists a plan.

Use the development server console to inspect per-turn timing, first goal tags, tool names, token usage and error categories. No transcript is logged. Evidence markers such as {{A.home}} resolve from TypeScript results. Validation checks numeric claims, references and common unsafe wording. Free prose can still misstate a fact or a trade-off. Review manually before considering release.

## Comparison procedure

Run npm run eval:assistant for local rules, add -- --final for the reserved set or -- --ollama --sample for an opt-in local inference trial. After separate paid authorization, export the server variables above and a positive ASSISTANT_EVAL_USD in the CLI environment. Run npm run eval:assistant -- --openai --paid --sample for one journey. Replace --sample with --final for the reserved set or omit it for development. Repeat with --anthropic after the OpenAI pilot. No .env file is loaded automatically by this CLI.

The paid runner accepts [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) and [Claude Sonnet 4.6](https://www.anthropic.com/news/claude-sonnet-4-6) only. Recheck availability, structured output support and [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) before paying. Candidate IDs are gpt-6.3-astra and claude-sonnet-4-6. Each invocation reserves a conservative 1.1 million input and 1,200 output tokens at upper rates before every call, including repairs. A cap below $17.672 for Astra or $6.627 for Sonnet blocks the first call. These are reservation amounts, not expected charges. Unknown usage keeps its reservation. The cap resets on each CLI invocation.

Record first-attempt goals separately from final draft matches, repairs, failed turns, median latency and estimated total cost. A failed turn stops that conversation. Use the [Phase 3.2 rubric](assistant.md) and require under 5% failed turns and median latency under eight seconds. Blind human reviewers to provider identity. Keep model selection open pending paid trials and human review.
