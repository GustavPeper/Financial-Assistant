# Claude Code and Codex workflow

Both tools should reach the same project rules, choose offline checks by change area and use Graphify without a global installation. Keep provider settings and user permissions unchanged.

## Progress

- [x] 2026-12-29. Inspected the Graphify query for agent tooling, scripts/agents.mjs and scripts/graph.mjs. PowerShell could not resolve graphify. The local wrapper handled a Read event. Claude lacked check-evidence.
- [x] 2026-12-29. Route the hooks through the local wrapper, preserve their exit codes and prevent setup from replacing versioned guidance. Test from a nested directory.
- [x] 2026-12-29. Share the evidence procedure, document task selection and add a repeatable check for integration drift. Run npm test and refresh the graph.

If interrupted, inspect git status before resuming. Keep the existing edits to both root guides and both development and tooling guides. If Graphify is missing, use the CLI repair instructions in docs/tooling.md.

## Handoff

All 82 tests passed. Git Bash ran the three configured hooks from docs/ with the project path containing spaces. A PowerShell invocation initially stripped quotes around that path. Passing the original command through Node to Bash preserved them. Graphify refreshed the local graph. Fresh interactive discovery, full installer downloads and the performance trials in docs/agent-workflow.md remain untested.
