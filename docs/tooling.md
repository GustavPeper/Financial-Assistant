# Agent tools

Open the Git root in Claude Code and Codex. Both read the shared instructions through [AGENTS.md](../AGENTS.md) and [CLAUDE.md](../CLAUDE.md). The [Codex project guide](https://developers.openai.com/codex/guides/agents-md) explains directory scope. [Claude Code memory](https://code.claude.com/docs/en/memory) explains imports.

## Install on Windows

Use Node 24 LTS, Git, Python with venv and pip, and a shell with access to npm, PyPI, GitHub releases and Playwright's browser downloads. From the project root run `npm.cmd run agents:setup`. If you already connected the Codex Superpowers plugin, use `npm.cmd run agents:setup -- --codex-superpowers` to skip its duplicate Codex skills.

The script downloads third-party code at setup time. Review [the script](../scripts/agents.mjs) before running it. It installs project skill files, creates a Python environment and local CLIs in `.tools`, installs Chromium and adds the fastsh server to local MCP configs. Windows x64 and ARM64 are supported by this installer. Existing fastsh entries are preserved. No global command hooks are installed. Rerunning can refresh third-party skills. Review and retain the generated skills lockfile when available.

Restart both agents. Check Codex with `/skills` and `/mcp`, and Claude Code with `/skills`, `/memory` and `/mcp`. Enable project MCP servers only after reviewing their commands.

## UI skills

Follow the [shared UI workflow](../AGENTS.md#ui-work). The installer copies skills to `.agents/skills/` for Codex and `.claude/skills/` for Claude Code. The tracked lockfile supplies UI revisions. Keep both Emil skills on the same revision because [upstream merged the standalone review command](https://github.com/emilkowalski/skills/commit/4d18fa4f080c007f8cee0c3f09ada306857c364a). Brainstorming comes with Superpowers. No additional plugin hooks are needed.

Impeccable reads [product context](../PRODUCT.md) and [design guidance](../DESIGN.md). Keep them aligned with the [product brief](product.md). The first context check downloads the engine into the user cache. Run these checks from the Git root in PowerShell.

```powershell
.\.agents\skills\impeccable\scripts\impeccable.cmd context
python -B -X utf8 .agents/skills/ui-ux-pro-max/scripts/search.py "keyboard focus" --domain ux -n 1
.\.tools\node_modules\.bin\superdesign.cmd --version
```

For authorized external design work, sign in with `.\.tools\node_modules\.bin\superdesign.cmd login`. Ordinary checks require no account or generation.

| Tool | When to use it |
| --- | --- |
| [Superpowers](https://github.com/obra/superpowers) | Scope, plan, test and debug sizeable changes. The script installs skills. Native plugin hooks are separate. |
| [Impeccable](https://github.com/pbakaus/impeccable) | Audit hierarchy, contrast, typography and visual consistency. |
| [Emil Design Engineering](https://github.com/emilkowalski/skills) | Review interactions, keyboard behavior and reduced motion. |
| [Review Animations](https://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/review-animations) | Run `$review-animations` in Codex or `/review-animations` manually in Claude for a dedicated review. |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Search local UX, chart and accessibility guidance with Python. |
| [Frontend Design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | Build layouts and components within Gurr's visual language. |
| [Karpathy guidelines](https://github.com/forrestchang/andrej-karpathy-skills) | State assumptions and keep diffs focused and verifiable. |
| [Graphify](https://github.com/Graphify-Labs/graphify) | Map dependencies for every task. |
| [Prisma skills](https://github.com/prisma/skills) | Use CLI, client API and ORM setup skills for PostgreSQL work. |
| [Playwright CLI](https://playwright.dev/agent-cli/skills) | Explore the running app and encode regressions in the test suite. |
| [Superdesign](https://github.com/superdesigndev/superdesign-skill) | Explore alternatives with synthetic content. Never upload secrets, account data or private code. |
| [fastsh](https://github.com/QwinkleTee/fastsh) | Run related inspections through its MCP server within existing permissions. The installer checks the release SHA-256. |

## Always use Graphify

The [Windows agent installer](#install-on-windows) sets up Graphify and its agent skills. To install or repair only the Graphify CLI from the Git root in PowerShell, run these commands. On macOS or Linux, use `python3`, `.tools/graphify/bin/python` and `npm`.

```powershell
python -m venv .tools/graphify
.\.tools\graphify\Scripts\python.exe -m pip install graphifyy
npm.cmd run graph
```

The npm wrapper checks the project virtual environment first and then PATH. Use it for every Graphify command. Its default action builds or refreshes the structural code graph locally without model calls.

```powershell
npm.cmd run graph -- query "source ledger demo data" --depth 1
npm.cmd run graph -- def source
npm.cmd run graph -- path "source()" "ledger()"
```

Use the graph before source exploration. Start with `def`, `callers` or `outline` when you know the symbol or file. Use `query` to find entry points across files and `path` to trace a relationship. Read the source lines to confirm behavior, especially when an edge is marked `INFERRED`. The example path leads to the branch in `src/lib/source.ts` that uses the fictional ledger when there is no database URL.

The wrapper writes to `graphify-out/`. Use `GRAPH_REPORT.md` there for architecture overview, and keep the generated directory ignored. Run `npm.cmd run graph` again after code changes. For semantic extraction, use `$graphify .` in Codex or `/graphify .` in Claude Code and append `--update` for later semantic changes. Semantic extraction can consume model tokens. Keep analysis local unless external processing is authorized, and exclude secrets, generated files, personal data and third-party installations.

If a command fails, check `npm.cmd run graph -- --help` and rerun the CLI setup above if the executable is missing. For SQL migration lookups on Windows, install the optional parser in the same environment and refresh the graph.

```powershell
.\.tools\graphify\Scripts\python.exe -m pip install --only-binary=:all: "graphifyy[sql]"
npm.cmd run graph
```

If the graph remains unavailable or omits a relevant file type such as `schema.prisma`, inspect those files directly and report the gap in the handoff.
