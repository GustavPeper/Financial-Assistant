# Sparrum agent guide

Build a Swedish learning app for people who want a simple way to save. Keep the scope of each task small and explain important engineering choices so the developer can learn from them.

## Every task

1. Always use Graphify. From the Git root run `npm run graph`, then `npm run graph -- query "relevant symbol or feature"`. Read the relevant parts of `graphify-out/GRAPH_REPORT.md`. Trace dependencies with `npm run graph -- path "A" "B"`. Verify results against source, especially inferred edges. Refresh again after changes. See [tooling](docs/tooling.md) for semantic updates and installation. If unavailable, attempt recovery, record the error, inspect the files directly and flag the missing graph in the handoff.
2. Check Git status and preserve unrelated edits. Read [product and data rules](docs/product.md). For model, search or recommendation work also read [AI design](docs/ai.md) and [the evidence checklist](.agents/skills/check-evidence/SKILL.md).
3. Identify the observable outcome and a way to test it. Use [PLANS.md](PLANS.md) for substantial, cross-layer or uncertain changes. Keep ordinary fixes direct. Consult the installed Next.js docs in `node_modules/next/dist/docs/` when available.
4. Reproduce bugs first. Implement one testable change at a time. Check the diff and run relevant tests. Report exact checks, failures and remaining uncertainty. Update docs when commands, data contracts or conventions change.

## Boundaries

- Next.js App Router, strict TypeScript, npm, Node runtime. Default to Server Components. Keep database and provider code server-side. No credentials in client bundles, logs, prompts, screenshots or commits.
- PostgreSQL via Prisma. Edit `prisma/schema.prisma` and add a forward migration. Never edit generated code, reset shared databases or run the demo seed against hosted data.
- Fictional Sweden-based profiles only. Keep money in integer öre, expenses negative, booking dates as calendar dates, horizons in months. Compute totals in code. The UI speaks plain Swedish.
- Do not invent current products, rates, fees, guarantees or sources. Ground financial comparisons in dated, verified evidence. No live banking, trading, public deployment or paid model calls as part of normal tests.

## Local checks

Use Node 24 and install dependencies first. `npm test` and `npm run eval` run offline. See [the development guide](docs/ai-development-guide.md). Never enable live AI during ordinary checks. Keep descriptions out of prompts and render numbers from the evidence registry. `npm run check` runs lint, strict type checking, tests and a production build after installation. Run `npm run test:e2e` for UI work. For schema changes apply migrations on a disposable local database, seed twice and check row counts. See [README](README.md) for first setup. Use applicable skills from [tooling](docs/tooling.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
