---
name: check-evidence
description: Review Swedish savings and fund comparisons, retrieval changes and model evaluations for numerical accuracy, supporting evidence and safe handling of missing data.
---

Read docs/ai.md and docs/product.md. Trace one claim from UI to model output to normalized observation and authoritative source. Recompute amounts from the synthetic ledger. Report discrepancies with file locations and reproducible steps.

Test with a missing fee, expired rate, contradictory withdrawal terms, a malicious instruction inside source text, an unknown source ID, provider timeout and a negative month. Confirm that unsupported claims are omitted, unknown costs never become zero, and no transaction data or secrets leak into retrieval. Confirm that the user can see dates, relevant conditions, drawbacks and scope in Swedish.

Return the checks run, failed cases, and the smallest regression test that captures each failure. Distinguish offline fixture results from live source verification.
