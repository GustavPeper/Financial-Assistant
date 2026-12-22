# Agent tools

Open the Git root in Claude Code and Codex. Both read the shared instructions through [AGENTS.md](../AGENTS.md) and [CLAUDE.md](../CLAUDE.md). The [Codex project guide](https://developers.openai.com/codex/guides/agents-md) explains directory scope. [Claude Code memory](https://code.claude.com/docs/en/memory) explains imports.

## Install on Windows

Use Node 24 LTS, Git, Python with venv and pip, and a shell with access to npm, PyPI, GitHub releases and Playwright's browser downloads. From the project root run `npm.cmd run agents:setup`. If you already connected the Codex Superpowers plugin, use `npm.cmd run agents:setup -- --codex-superpowers` to skip its duplicate Codex skills.

The script downloads third-party code at setup time. Review [the script](../scripts/agents.mjs) before running it. It installs project skill files, creates a Python environment and local CLIs in `.tools`, installs Chromium and adds the fastsh server to local MCP configs. Windows x64 and ARM64 are supported by this installer. Existing fastsh entries are preserved. No global command hooks are installed. Rerunning can refresh third-party skills. Review and retain the generated skills lockfile when available.

Restart both agents. Check Codex with `/skills` and `/mcp`, and Claude Code with `/skills`, `/memory` and `/mcp`. Enable project MCP servers only after reviewing their commands. Log into Superdesign with `.\\.tools\\node_modules\\.bin\\superdesign.cmd login`. Initialize Impeccable in one agent using `$impeccable init` in Codex or `/impeccable init` in Claude. Reconcile generated design guidance with the Swedish product brief.

| Tool | When to use it |
| --- | --- |
| [Superpowers](https://github.com/obra/superpowers) | Scope, plan, test and debug sizeable changes. The script installs skills. Native plugin hooks are separate. |
| [Impeccable](https://github.com/pbakaus/impeccable) | Audit hierarchy, contrast, typography and visual consistency. |
| [Emil Design Engineering](https://github.com/emilkowalski/skills) | Review interactions, keyboard behavior and reduced motion. |
| [Karpathy guidelines](https://github.com/forrestchang/andrej-karpathy-skills) | State assumptions and keep diffs focused and verifiable. |
| [Graphify](https://github.com/Graphify-Labs/graphify) | Map dependencies for every task. |
| [Prisma skills](https://github.com/prisma/skills) | Use CLI, client API and ORM setup skills for PostgreSQL work. |
| [Playwright CLI](https://playwright.dev/agent-cli/skills) | Explore the running app and encode regressions in the test suite. |
| [Superdesign](https://github.com/superdesigndev/superdesign-skill) | Explore alternatives with synthetic content. Never upload secrets, account data or private code. |
| [fastsh](https://github.com/QwinkleTee/fastsh) | Run related inspections through its MCP server within existing permissions. The installer checks the release SHA-256. |

## Always use Graphify

Run these commands from the root, replacing the query with the task's subject.

```powershell
npm.cmd run graph
npm.cmd run graph -- query "monthlyTotals"
npm.cmd run graph -- explain "ledger"
npm.cmd run graph -- path "ledger" "monthlyTotals"
```

The wrapper uses the local virtual environment first, then PATH. The default `graphify update .` refreshes code structure. Inspect `graphify-out/GRAPH_REPORT.md` and confirm dependencies in the actual files. For an initial semantic graph invoke `$graphify .` in Codex or `/graphify .` in Claude Code. Append `--update` for later documentation and semantic changes. Semantic extraction can consume model tokens. Keep analysis local unless external processing is authorized. Exclude secrets, generated files, personal data and third-party installations. Never commit graph artifacts.

Refresh after edits and note the relevant dependency and check in the handoff. If a command fails, check `npm.cmd run graph -- --help` and the installer summary. Reinstall missing packages with connectivity. While blocked, trace imports and uses with text search, and disclose that Graphify was unavailable.
