# Phase 2 · Swedish financial analysis

## Outcome

Choose a fictional household, review its cash flow and select **Analysera min ekonomi**.
Read a short Swedish overview, three prioritized findings, expandable dated evidence
and a practical next step. Regeneration uses the selected ledger. Preserve Sparrum's
green and cream design. Exclude real banking, chat, products, investing, retrieval,
deployment and paid experiments.

## Starting point and progress

- [x] 2026-12-22 · Read the project guides and inspected the starter. Preserve the
  modified README and untracked Phase 1 files. Run commands from the Git root.
- [x] 2026-12-22 · Both existing tests passed with Node 26.15.1. Source trace in
  place of unavailable Graphify: src/app/page.tsx reads Prisma or ledger() from
  src/lib/demo.ts, then monthlyTotals() uses signs alone. The 558 category postings
  span 2023–2025. A matched 1,000 kr transfer inflated both totals by 1,000 kr.
  A 500 kr refund appeared as income. The schema blocks repeated categories per day.
- [x] 2026-12-22 · Initial infrastructure attempt blocked. npm install returned EACCES even
  with a workspace cache. Offline installation returned ENOTCACHED for the Anthropic
  SDK. Graphify refresh, query, path and help failed with ENOENT. pip found no
  available graphifyy distribution. PostgreSQL 19 is installed. Port 55432 did
  not respond and a separate loopback test returned EACCES.
- [x] 2026-12-22 · Partial database verification in disposable PostgreSQL 19
  single-user mode. Despite initdb restricted-token warnings (87), the original
  migration applied and both tables had RLS enabled. Loaded profiles and ledger()
  through direct SQL twice. Each pass returned 3 profiles and 558 rows matching
  all transaction fields. Temporary clusters removed. Prisma migrations, seed
  scripts, network connections, browser and production build remain unverified.

## Milestones and recovery

0. **Original prerequisites** · In a connected Windows session with loopback access and Node
   24 LTS, run `npm.cmd run setup` against a dedicated local financial_assistant
   database. Review package-lock.json. Run `npm.cmd run agents:setup`, verify skill
   discovery and Chromium. Run `npm.cmd run graph`, query monthlyTotals, trace
   ledger to monthlyTotals and read graphify-out/GRAPH_REPORT.md. Run db:seed
   and db:verify again, check 558 postings, run check and test:e2e and inspect
   the running app. Use npm.cmd run for named scripts. Resolve failures before
   feature work, per the agreed infrastructure gate.
1. **Data** · Update prisma/schema.prisma with a forward migration, seed and verify
   scripts and generator. Keep Sara (CSN), Amir (salary) and Elin (freelance).
   Add family, high discretionary spender and near-retiree. Give each 36 fixed
   months of itemized Swedish transactions, stable IDs, opening balances,
   reconciled spending and savings accounts, paired transfers and linked refunds.
   Test fresh and upgraded disposable databases. Seed and verify twice, compare
   full records in stable order. Inspect migration status on failure and retry
   on a clean disposable database. Never reset shared data.
2. **Metrics** · Test src/lib/finance before model work with npm.cmd test. Use
   integer öre, calendar dates and explicit coverage. Refunds reduce spending.
   Exclude transfers. Separate income less expenses from cash remaining after
   borrowing and principal. Report actual savings balances separately. Calculate
   monthly means, medians, meaningful rates, category shares, fixed and variable
   costs, recurrence, income variability, changes, anomalies and seasonality.
   Emphasize the last 12 calendar months within 36. Test gaps, zero income,
   deficits, rounding and the two starter regressions. Document formulas.
3. **Offline baseline** · Create independent versioned golden cases in evals/
   for all profiles and adversarial inputs. Implement a metric-driven Swedish
   mock. Changing ledger values must change findings without persona scripts.
4. **Providers** · Build a shared server pipeline in src/lib/ai with lazy official
   SDK adapters, OpenAI Responses and Anthropic Messages structured parsing,
   Zod, cancellation, timeout, bounded transient retries and usage accounting.
   Verify installed SDK docs and test intercepted HTTP including refusals and
   invalid responses. Default .env.example to mock with live disabled, explicit
   model selection and server-only keys. Never call paid providers during checks.
5. **Evidence** · Version two prompts and compact versus extended aggregate
   contexts. Exclude untrusted descriptions. Let models explain selected findings
   in Swedish. Validate evidence IDs, profile, period and direction. Resolve all
   figures from the metric registry. Reject unsupported claims. Show labeled
   verified facts and retry on failure. Test malicious descriptions and unknown IDs.
6. **Evaluations** · Add npm.cmd run eval, -- --compare-prompts, -- --compare-contexts
   and eval:report. Compare grounded claims, pattern recall, abstention, unsupported
   claims, validity, latency, usage and estimated costs in JSON and Markdown.
   Separate human Swedish quality and relevance rubric. Label mock measurements.
   Require explicit opt-in and USD cap for future live runs. Reserve worst-case
   costs before each attempt and refuse unknown pricing or exhausted budgets.
7. **UI** · POST /api/analysis accepts a known profile ID and loads records on the
   server. Preserve the chart and table, handle empty/loading/error states and
   distinguish mock, fallback and live results. Clear results on switch or reload.
   Test mobile, keyboard, reduced motion, regeneration and stale responses via
   npm.cmd run test:e2e. Use installed design skills with fictional content only.
8. **Inspector and handoff** · Local development only /dev/ai displays bounded
   in-memory traces with sanitized context, input/output, validation, model,
   prompt, latency, usage, cost, retries and errors. Verify production exclusion.
   Write docs/{ai-architecture,prompt-engineering,evaluations,financial-analysis,
   ai-development-guide}.md with diagrams and experiments. Update README, agent
   guides and product/tooling notes. Refresh Graphify and verify against source.

## Acceptance and handoff

At each interruption record the date, last passing command and next action here.
Run npm.cmd run check, eval and test:e2e. Demonstrate the six journeys, timeout
fallback, transfer invariance and a changed ledger. Trace a displayed claim back
to the transactions. Report files, architecture, key setup, run commands, checks,
limitations, learning exercises and Phase 3 suggestions. Separate offline,
intercepted SDK and live evidence. 
## Progress after local setup · 2026-12-22

- [x] Node 24.24, Prisma 7.10.1 and the SDKs installed. Graphify confirmed Home to ledger and monthlyTotals. Phase 1 check passed. The PostgreSQL log confirmed readiness. Chromium passed the original smoke test using the built preview in process. Because the sandbox still denies TCP connections, those checks and the user's completed setup were used as the baseline.
- [x] Forward migration tested in PostgreSQL 19 single-user mode against empty tables and a legacy row. Two direct SQL loads each produced 6 profiles and 10,092 transactions. No persistent user database was changed.
- [x] Financial engine, guarded SDKs, UI, inspector, evaluations and guides implemented. The transfer and refund regressions now pass. Noel's signed ledger independently totals −7,587,237 öre in 2025.
- [x] npm.cmd run check passed with 18 tests, lint, generation, type checking and production build. OneDrive EPERM during repeat build required moving generated .next to .tools/previous-next-build. The offline two-prompt by two-context matrix passed 56/56. SDK requests used intercepted HTTP. No live model calls.
- [x] Four Playwright scenarios passed in Chromium with the compiled Next preview and POST handler routed in process. Verified production /dev/ai returned 404. Normal test:e2e timed out waiting for localhost. No claims of a connected browser run.
- [ ] Next action in an unrestricted local shell: follow docs/ai-development-guide.md to deploy, seed twice and verify through Prisma, then run npm.cmd run test:e2e. Local tsx failed in os.userInfo (uv_os_get_passwd) and sandbox TCP returned EACCES. Live AI is intentionally unverified. Review natural language grounding manually before drawing conclusions about real model quality.
