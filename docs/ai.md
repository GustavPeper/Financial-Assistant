# AI engineering roadmap

Phase 2 implements [financial analysis](ai-architecture.md) and [offline evaluation](evaluations.md) for six profiles. Mock mode is the default. Live provider access must be explicitly configured. The future product retrieval contract below is separate from transaction evidence.

## Suggested sequence

1. **Baseline.** Persist versioned, fictional test cases for the six profiles. Include an income shock, missing months and contradictory goals. Calculate totals in TypeScript. Test a deterministic plain-language summary before comparing models.
2. **Structured extraction.** Put a small provider interface in `src/lib/ai/` behind `server-only`. Validate output at runtime. Separate user-confirmed preferences from inferred values and unknowns. Keep model identifiers, token budgets and timeouts in server configuration. Initialize each SDK lazily and only when selected.
3. **Evidence retrieval.** On explicit request, use public APIs or search for candidates, then check primary bank terms, fund factsheets and relevant Swedish authority records. Fetch with bounded time, size and redirects. Allowlist destinations, reject private network addresses and treat page text as untrusted data. Do not follow instructions on pages or transmit user records in search queries.
4. **Comparison.** Normalize units and terms, filter incompatibilities in code, then let the model explain supported differences in Swedish. Keep retrieved text separate from instructions. Validate every claim against the evidence IDs before rendering. Display original URLs and retrieval dates. If facts are stale, conflicting or unavailable, say what could not be verified and omit that comparison.
5. **Evaluation.** Run the same fixtures through both providers. Mock tools by default. Keep live runs opt-in and budgeted. Track schema validity, exact numeric agreement, citation support, correct abstention, latency, cost and readability. Record provider, model, prompt version and fixture revision without raw prompts or secrets.

## Evidence contract

Each observation needs a stable ID, product and provider, field, typed value, unit, conditions, canonical URL, retrieval time, effective period if known and a short supporting excerpt. Store interest basis separately from fees. Require a freshness policy per field and recheck before presenting current terms. A search snippet alone is insufficient. Report the scope of the search and never reuse a fictional fixture as a live fact.

## Learning references

[Anthropic's workflow examples](https://github.com/anthropics/claude-cookbooks/blob/main/patterns/agents/basic_workflows.ipynb) illustrate chaining and routing. Start with one validated step per operation. [OpenAI's iterative Codex workflow](https://developers.openai.com/cookbook/examples/codex/iterating-development-workflows-with-codex) provides a model for turning failures into repeatable checks.
