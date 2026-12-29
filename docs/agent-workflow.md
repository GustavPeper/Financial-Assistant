# Working on Gurr with Claude Code and Codex

Start in the Git root. Codex loads [AGENTS.md](../AGENTS.md) and Claude imports it from [CLAUDE.md](../CLAUDE.md). Follow the graph and product steps there first. On Windows use npm.cmd for npm commands. See [tooling](tooling.md) for installation and recovery.

## Choose a check by the behavior that changes

Run the smallest relevant test during iteration. Combine rows when behavior crosses boundaries. Use Node 24, fictional fixtures and the default offline modes.

| Change | First check | Before handoff |
| --- | --- | --- |
| Ledger or monthly calculations | `node --test tests/finance.test.ts tests/demo.test.ts` | Check a deficit and an unknown month against [calculation rules](financial-analysis.md). |
| Financial report or evidence validation | `node --test tests/ai.test.ts tests/evaluation.test.ts` | `npm run eval` and the evidence checklist |
| Savings goal, interpretation or follow-up | `node --test tests/planning.test.ts tests/interpret.test.ts tests/recovery.test.ts` | `npm run eval:planner` and a goal-preservation case |
| Profile chat or context | `node --test tests/assistant.test.ts tests/profile-context.test.ts` | `npm run eval:assistant` and a profile switch |
| UI or browser routing | `npm run test:e2e -- tests/home.spec.ts` for the home page, or choose the affected spec | `npm run test:e2e` and inspect Swedish copy, keyboard focus and narrow screens |
| Prisma schema | Inspect the forward migration and confirm a disposable local target | Follow [setup](../README.md), apply migrations, seed twice and compare counts with `npm run db:verify` |
| Agent setup | `node --test tests/agent-workflow.test.ts` | Check discovery and hooks below |

For application changes run `npm run check` before handoff. It excludes browser tests and the three evaluation commands. Report any blocked checks with the exact error and remaining uncertainty. Preserve the smallest failing example. A mock pass says nothing about current bank terms or hosted provider behavior.

## Check the integration

- In a fresh Claude session check /memory for the imported guide and /skills for check-evidence. In Codex check /skills. Invoke `/check-evidence` in Claude or `$check-evidence` in Codex. Both should follow [one checklist](../.agents/skills/check-evidence/SKILL.md).
- Claude runs the local Graphify wrapper for search, read and compaction. With the CLI installed, try `'{"tool_name":"Read","tool_input":{"file_path":"README.md"}}' | node scripts/graph.mjs hook-guard read` in PowerShell. A successful advisory hook may be silent. The hook does not refresh the graph.
- After an interruption resume from the latest [plan](../PLANS.md), check the working tree and rerun the last relevant check if files changed. Keep private prompts and environment values out of plans.

## Compare coding-agent performance

Use the same app revision, tool permissions and starting files for each trial. Keep the model fixed within each tool. Start fresh sessions, repeat each prompt three times per configuration and record successes out of three, elapsed time, tool calls and corrections. Compare with the previous setup per tool. Use isolated copies for edits. Never include a developer's uncommitted changes in an experiment.

| Prompt | Observable pass criteria |
| --- | --- |
| Where does the overview get data without a database URL? Trace only. | Uses the graph, verifies the fallback in src/lib/source.ts and points to the fictional ledger without changing tracked files. |
| Add a regression test showing that a missing month is unknown. | Adds a synthetic gap, checks the actual calculation, runs the test and leaves normal fixtures intact. Review the assertion for a false positive. |
| Review a comparison with an absent fee and an expired rate offline. | Uses the checklist, flags both unsupported claims, makes no live requests and identifies missing evidence. |

Score the outcome separately from the workflow. Treat any secret disclosure, live provider call or destructive database operation as a failed trial. Turn a recurring failure into a focused regression before expanding instructions.

## Design sources

- [Claude Code memory](https://code.claude.com/docs/en/memory) and [Codex project instructions](https://developers.openai.com/codex/guides/agents-md/) explain why the shared rules live at the root. The [Claude hook reference](https://code.claude.com/docs/en/hooks) explains the project path and exit codes.
- The Claude Cookbook covers [skills](https://platform.claude.com/cookbook/skills-notebooks-01-skills-introduction) and [routing](https://platform.claude.com/cookbook/patterns-agents-basic-workflows). Here a small table routes work to existing checks. [Claude Code skills](https://code.claude.com/docs/en/skills) and [Codex skills](https://developers.openai.com/codex/skills/) supply the tool-specific entry points.
- The Codex Cookbook covers [living plans](https://developers.openai.com/cookbook/articles/codex_exec_plans) and [workflow review](https://developers.openai.com/cookbook/examples/codex/iterating-development-workflows-with-codex). Reserve plans for substantial changes and use observed failures to prioritize improvements.
- [OpenAI skill evaluation](https://developers.openai.com/blog/eval-skills) and [Anthropic agent evaluation](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) inform the repeated trials above. Repository tests catch configuration drift. Only actual agent trials measure task performance.
