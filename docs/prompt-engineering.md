# Prompt experiments

Read build, mock and grounded in src/lib/ai/service.ts alongside facts in evidence.ts.

1. Stable Swedish instructions define voice, audience and the rule that input is data.
2. Domain constraints exclude invented causes, guarantees, products and arithmetic in prose.
3. Version v1 balances priorities and positive observations. Version v2 emphasizes risk, variability and seasonality.
4. Context is serialized separately from instructions. Compact includes normalized totals, coverage and eligible facts. Extended adds monthly aggregates, fixed and variable spending and medians. The registry uses controlled categories. Merchant strings, descriptions, account identifiers and names are excluded.
5. The response schema requires an overview, evidence-linked observations and a next step. The app supplies amounts, periods and titles.

Prompt injection is easiest to control by keeping arbitrary strings out of the model input. The injection fixture changes both merchant and description. No model tools, financial product lookups or externally supplied URLs are enabled.

A valid JSON shape does not establish truth. Check the ID against this request's facts, priority, topic and direction, then render the authoritative value from the registry. The prose filter catches digits, common number words, products and some contradictions. It cannot prove unrestricted Swedish prose correct. Review implications and unsupported causal explanations manually. Prefer controlled sentence templates if stronger guarantees become necessary.

## Exercise

Keep v1 and v2 unchanged, add a version in prompts, register it in configuration, Options and scripts/eval.mjs, then compare identical fixtures. Change one variable at a time. Inspect the input in the developer page and compare coverage and byte counts first. Mock runs deliberately reuse deterministic explanations. Only a separate authorized live experiment could establish whether changed instructions improved model behavior.
