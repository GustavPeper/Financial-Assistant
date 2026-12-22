# Product brief

A first-time saver in Sweden should be able to answer three questions in plain Swedish. How much usually remains each month? When might I need this money? What trade-offs should I compare? Keep the default experience short, with details and sources available on demand.

## Current slice

The app is a private learning demo called Sparrum. Six fictional profiles cover studying, stable employment, freelancing, family life, high spending and approaching retirement. The generator in `src/lib/demo.ts` creates 2023–2025 itemized transactions with stable profile and transaction IDs.

The overview shows observed months in 2025. The fixtures have no gaps. A missing month in future data means unknown, never zero. A monthly remainder includes income less net spending, plus borrowing less principal repaid. See [the full calculation rules](financial-analysis.md). It does not establish a safe amount to invest. The preference amount is a separate input.

## Future journeys

1. Let users choose a demo profile, inspect monthly income and spending, then confirm a one-off or recurring amount in SEK, desired access date, risk tolerance and optional preferences. Clarify unclear or conflicting goals.
2. Show irregular spending and deficits as well as typical months. Ask about cash needed soon and emergency reserves before using a surplus in a scenario.
3. Compare Swedish savings accounts on terms, interest conditions, fees, withdrawal restrictions, notice periods, lock-in and verified deposit protection. For index funds compare benchmark, scope, cost, currency exposure, risk and availability through Swedish providers.
4. Present a short list with reasons, trade-offs, dated evidence and coverage limits. Let the user change preferences or choose nothing. Never promise returns, claim exhaustive coverage or execute a transaction.

Use Swedish formatting, keyboard navigation, visible focus, and text alternatives to charts. Avoid unexplained jargon, urgency and risk conveyed by color alone. No real account data, personal identity numbers or bank credentials. Revisit privacy and regulatory requirements with qualified reviewers before any public use.
