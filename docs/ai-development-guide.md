# Running and studying Gurr

Before exploring code, refresh and query the repository's local knowledge graph. See the [Graphify setup and lookup commands](tooling.md#always-use-graphify).

Use Node 24, PowerShell and the Git root. For first-time installation follow the README. If Phase 1 is already installed, stop the development server and use these commands with the dedicated local demo database.

```powershell
npm.cmd run db:start
npm.cmd run db:generate
npm.cmd run db:deploy
npm.cmd run db:seed
npm.cmd run db:verify
npm.cmd run dev
```

Seeding replaces transactions for the six demo IDs. Verify 1,305 Sara, 1,491 Amir, 1,491 Elin, 1,995 family, 2,319 Noel and 1,491 Eva rows. To inspect without PostgreSQL, set `$env:DATABASE_URL = ""` only for the development process in a fresh shell. Closing that shell restores your normal configuration.

Open http://127.0.0.1:3000 and choose **Analysera min ekonomi**. Expand **Så har vi räknat**. Switch profiles and check that the old report disappears. Open /dev/ai in a separate tab and refresh after each run. Its rolling history is process-local. Inspect the selected facts, structured output, parsing result, latency, retries and available usage. Development traces are synthetic only.

## Model configuration

The default provider is mock. No account is necessary. For future authorized provider access, add the relevant server variables from .env.example to the existing ignored .env file. Preserve database URLs. Choose AI_PROVIDER=openai with OPENAI_MODEL and OPENAI_API_KEY or AI_PROVIDER=anthropic with ANTHROPIC_MODEL and ANTHROPIC_API_KEY. AI_LIVE_ENABLED must also be true. Restart Next. Every analysis or regeneration may then cost money. Return to mock and disable live access after use. Never use NEXT_PUBLIC_ for secrets. Do not copy credentials into prompts, reports or issues.

If the live selection cannot be satisfied, the app labels a deterministic fallback. Check the inspector for configuration errors, HTTP status, timeout, invalid structure or unsupported evidence. Default limits are 30 seconds per attempt, one transient retry and 1,600 output tokens.

## Experiments

1. Run the golden matrix and compare compact and extended context sizes. Locate what additional monthly information is available and what is deliberately absent.
2. In an isolated test, remove Elin's late payments. Predict the effect on income variation before running the engine. Compare annual cash flow and deficit months.
3. Reverse an observation's direction or invent a metric ID in tests/ai.test.ts. Observe the difference between schema success and evidence failure.
4. Compare the timeout fixture with the injected 429 response. Explain why only the latter retries.
5. Review the same report blind with two people. Turn disagreements into explicit rubric examples.

## Troubleshooting

Run npm.cmd run check and npm.cmd run test:e2e separately. Playwright launches the preview on port 3100. Stop competing Next dev processes first. A sandbox that denies loopback cannot run the standard browser server probe or reach PostgreSQL. Run those checks from ordinary PowerShell. If OneDrive locks a generated .next subdirectory and a build reports EPERM, stop Next, rename the generated .next directory to a fresh backup name and rebuild. Keep database and environment files intact.

See [architecture](ai-architecture.md), [metrics](financial-analysis.md), [prompts](prompt-engineering.md) and [evaluation procedures](evaluations.md).
