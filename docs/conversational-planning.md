# Phase 3 · Conversational planning

Select Amir, expand **Planera mitt sparande** and enter **60 000 kr om två år**. Select **Börjar från noll**, then **Ja, räkna ut**. Try **Ändra till 3 år** and confirm again. To compare a preferred monthly amount, write **2 000 kr i månaden**. To replace the existing earmarked sum, write **Redan avsatt 5 000 kr**. **Börja om** clears the draft.

The default is a guided, rule-based Swedish dialogue. It handles a goal amount, relative time in months or years, a starting amount and an optional monthly amount. Give one amount per message. It does not interpret calendar dates, compare funds, estimate returns or manage multiple goals.

## Recovery

Select Noel and expand **Få ekonomin i balans**. The planner uses this path for any complete 2025 ledger with negative total cash flow. Switch to a savings goal with the link inside. Switching clears the current conversation.

1. Try **Shopping 4 000 kr** and **Utemat 2 500 kr**. Each amount is a monthly reduction in whole kronor. The latest amount replaces the previous one for that category. Enter **Shopping 0** to remove a cut.
2. Ask for **Marginal 1 000 kr** to try leaving money over after covering the shortfall. Expand the table to compare changes with 2025 monthly averages.
3. Use **Föreslå ny fördelning** to replace the edits with a proportional example. Review or change it before choosing **Ja, visa planen**. The plan includes spending limits, behavior changes and a review schedule.

Noel's 7,587,237 öre annual deficit requires a monthly improvement of 632,270 öre rounded up. Monthly category ceilings are annual net spending divided by twelve and rounded down to öre. The suggestion allocates the gap plus chosen margin in proportion to shopping, restaurants, travel and subscriptions. Cuts round up to whole kronor and cannot exceed average spending. A shortfall remains visible if these categories cannot cover it. This replays a historical average, so it cannot guarantee a positive month or account for locked contracts.

## Optional model interpretation

Use **Hur mycket brukar bli över?** before choosing a target, or ask about a time period. After confirming a goal, try this sequence with Amir.

1. “Hur mycket kan jag spendera och spara de närmaste 24 månaderna? Hur gör jag med buffert och ETF?”
2. “Buffert 12 000 kr” tests the extra amount still needed. A new entry replaces the previous shortfall.
3. “Och om jag bara har ett år?” changes the example while keeping the buffer.
4. “Och om jag bara kan spara 2 000 kr i månaden?” tests a contribution to the goal. The buffer stays separate.
5. “Varför?” shows how the example would have worked in the weakest month.

These examples leave the original goal alone. An explicit edit such as “Ändra till 3 år” starts a fresh review. Spending includes principal payments. The historical comparison excludes new loans, requires twelve months and makes no ETF allocation.

“Sex månader till” adds six months to the latest example. “Om sex månader” uses six months in total. “Skulle det funka med 1 800 kr i månaden?” tests a contribution to the goal while retaining the separate buffer. In recovery mode an explicit category such as “restauranger” takes precedence over a conflicting model guess. A single cut mentioning multiple categories needs clarification. See [planner evaluation](evaluations.md#swedish-planner-follow-ups).

The planner starts in **Guidad demo**. Under **Tolka svar med**, choose a model to interpret free text. For savings questions it selects a primary explanation, an optional second topic and a follow-up. Sparrum also checks explicit topics and periods. The Swedish sentences come from the fact registry in `src/lib/budget.ts`. Unverified model prose and amounts never appear. The spending recovery flow still uses category classification, for example “restauranger” means Utemat.

For local inference install [Ollama for Windows](https://docs.ollama.com/windows), start it and run these commands in ordinary PowerShell.

```powershell
ollama pull qwen3:4b
ollama list
Invoke-RestMethod http://127.0.0.1:11434/api/tags
```

Select **Ollama · lokal** and try **Jag vill dra ner på restauranger med 2 000 kr**. Look for **Tolkat med Ollama**. The first request may take longer while the model loads. To use another local model supporting [structured output](https://docs.ollama.com/capabilities/structured-outputs), set OLLAMA_MODEL and restart Next. The endpoint stays on 127.0.0.1 and redirects are disabled. Keep the local installation configured for offline inference.

For hosted interpretation only after explicit authorization, keep AI_PROVIDER=mock for the separate analysis feature, set AI_LIVE_ENABLED=true, and supply OPENAI_MODEL with OPENAI_API_KEY and/or ANTHROPIC_MODEL with ANTHROPIC_API_KEY in the existing ignored .env. Restart Next. Only configured hosted options appear. Selecting one allows paid requests on subsequent free-text submissions. The evaluation budget does not cover this endpoint. Return to guided mode and disable the flag after use.

POST /api/planner accepts same-origin local JSON with provider, stage, message (up to 800 characters) and optional context. Savings context includes a horizon in months, goal and buffer flags, historical fit and up to eight recent topic labels. Prior messages, balances, transactions and amounts from the draft stay in the browser. The current message itself may contain amounts. Use fictional information. Contextual responses include intent, topics and next. Without context the API returns only intent.

Simple guided entries and control buttons bypass inference. On uncertainty, recognizable budget questions use the local calculation and ambiguous edits ask for clarification. **Fortsätt i guidat läge** cancels a pending interpretation and uses guided rules for the current text. A transport failure also returns to guided mode. The planner never switches to another provider automatically.

## Data flow

The overview loads the same selected ledger as Phase 2. A small client component receives monthly balances, gross borrowing and eligible recovery category averages. Guided mode keeps free text in memory. Reloading or switching profiles clears the draft. The component retains the ten most recent exchanges while open.

The dialogue updates one draft at a time, asks about missing information and waits for confirmation. A changed input triggers another review. The calculation uses integer öre, with no assumed return. Monthly need is the positive part of target minus earmarked savings divided by months, rounded up to the next öre. The user's entire savings balance is never allocated automatically.

Historical fit counts the observed months where cash remaining less gross loan proceeds could cover the required monthly amount. Interest and principal remain outflows, refunds offset costs and internal transfers cancel. No full-year margin or break-even estimate is available for partial years. A negative average before borrowing can reflect student financing as well as a spending deficit. The comparison cannot determine whether a future commitment is safe.

## Verification

Run `npm.cmd test` for arithmetic, multi-turn scenarios and intercepted SDK and Ollama tests. Run `npm.cmd run test:e2e` with local network access for the mobile browser flow and existing reports. For manual evaluation try the same paraphrase on each enabled provider, compare intent selection and keep live results separate from the intercepted tests.
