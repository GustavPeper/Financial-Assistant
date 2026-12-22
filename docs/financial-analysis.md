# Reading Sparrum's figures

All records are fictional SEK transactions in 2023–2025. The first screen reports the last observed month of 2025. The analysis summarizes observed months in 2025 and uses earlier years for comparisons. Amounts in code are integer öre, expenses are negative postings and calendar dates use UTC date parts to avoid time-zone shifts. Amounts displayed as spending have the opposite sign.

## Ledger and coverage

The seeded generator combines fixed household plans with repeatable pseudo-random amounts and dates. A merchant can occur several times on one date. The key is profile plus entry ID. Each savings transfer has two opposite legs sharing a link. Refunds carry the purchase ID and category. Demo balances start at openingOre (spending) and savingsOre (savings), separate from the preference amount. Add all signed postings on each account to obtain its closing balance. Seed tests reconcile transfers and check balances after each posting.

A calendar month with no records is unknown. A month with records and no income contributes zero income. The engine cannot detect an incomplete month with some records. It expects already classified postings and a single profile. Production bank imports would require new classification, coverage, currency and reconciliation work.

## Formulas in src/lib/finance.ts

| Measure | Calculation and interpretation |
|---|---|
| Income | Salary, grants and other income, excluding loans, refunds and own-account transfers |
| Expenses | Purchases less refunds on their booking dates. A late refund can produce a negative category subtotal |
| Financing | Loan proceeds less principal repaid. Interest remains an expense |
| Cash remaining | Income − expenses + financing. Internal transfers affect neither side |
| Savings rate | (Income − expenses) / income in basis points, rounded to the closest basis point. Undefined for nonpositive income or loan proceeds. This operating margin can be negative and differs from savings deposits |
| Typical month | Arithmetic mean or sorted middle value, averaging the middle pair when even. Round to öre using Math.round, ties toward positive infinity. No observations gives null |
| Monthly change | Current cash remaining less the previous calendar month's remaining amount. No change estimate across gaps |
| Category distribution | Net category expense / positive net total in basis points. Fixed costs use fixture tags. Variable costs are the residual |
| Recurring | Tagged fixed costs to the same merchant in at least six distinct months with maximum amount at most 120% of the minimum. The sum covers observed payments only |
| Stability | Highest less lowest monthly income with at least three observations. Flag ranges over half the mean. This measures variation without assigning a cause |
| Trend | 2025 expenses less 2024 expenses, only with both complete years. Highlight the largest eligible category increase over 5,000 kr excluding one-off expenses |
| Unusual months | At least six observations. Expenses exceed the median plus the larger of 1,000 kr or three median absolute deviations |
| Seasonality | The same calendar month exceeds its own year's median by more than 10% in all three complete years |
| Other priorities | Flag net deficits first. Highlight dining, shopping and travel when together above 35% of spending. Require three observed months to generate a narrative |

Thresholds are demo heuristics. Neither the engine nor the model establishes causality or a safe future investment amount.

## Trace one observation

For Noel, sum the signed 2025 postings across both accounts. Transfer pairs cancel. The result is −7,587,237 öre. The deficit evidence ID carries that total, the model selects the ID, and the renderer formats it as −75 872,37 kr under **Så har vi räknat**. Compare the independent golden total in evals/cases.ts. Changing a posting should invalidate the old expectation until the difference is reviewed.
