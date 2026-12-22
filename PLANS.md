# Execution plans

For work spanning data, UI and model behavior, write a short living plan in `docs/plans/<feature>.md`. A new session should be able to continue using only the repository. Use relative paths and commands run from the Git root. Update it at milestones and interruptions.

## Template

- **Outcome** — Who benefits, what they can do, and how to observe it. State exclusions.
- **Starting point** — Relevant Graphify paths, confirmed source files, fixtures and assumptions. Explain unfamiliar terms.
- **Milestones** — For each independently testable change, list files, commands and expected output. Include recovery for failed migrations, unavailable providers and interrupted work.
- **Progress** — Check off completed steps with dates and record the next concrete action.
- **Decisions and discoveries** — Record trade-offs and short evidence. Remove any secrets.
- **Acceptance** — Demonstrate the user journey, a failure case and a regression check. Include before/after evidence for behavior changes.
- **Handoff** — Summarize actual results, open risks and remaining work. Reconcile this with the original goal before closing.

See the [Codex cookbook on execution plans](https://developers.openai.com/cookbook/articles/codex_exec_plans) and [Claude Code best practices](https://code.claude.com/docs/en/best-practices).
