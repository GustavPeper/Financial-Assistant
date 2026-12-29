# Gurr

Gurr is a Swedish learning project. Start at `/` and try “Jag vill spara 40 000 kr till en resa.” Choose **Fortsätt**. **Nej tack** keeps the prompt on the device and opens the simple planner. **Ja, analysera min ekonomi** starts a conversation using fictional User 1. Only enter fictional details. Reloading or **Börja om** clears the conversation and plan. No account is connected.

With consent, `POST /api/journey/chat` requires `consent: true`, a message of up to 4,000 characters, a validated draft and up to six recent messages. It returns a Swedish reply, updated draft, monthly historical remainders and an optional proposal. The server selects the synthetic ledger. OpenAI gets aggregates, draft and messages only when enabled and metered. Without OpenAI, the guided demo accepts one amount per reply. Try **Nej**, **10000**, **20000**, **1000**. Open **Visa min sparplan**, change the total to 5000 and approve to explore ten months. A provider failure offers retry or the simple planner. The earlier prompt extraction endpoint is no longer called by the homepage.

The household demos remain at `/?profil=sara`. Six households share 10,092 synthetic transactions from 2023–2025. Select **Analysera min ekonomi** to see a Swedish explanation with expandable evidence. The default mock uses the selected ledger.

## Planning with Phase 3

Try **Prata med Gurr** with any profile, **Planera mitt sparande** with Amir or **Få ekonomin i balans** with Noel. See [profile chat and spending limits](docs/plans/profile-chat.md) and [guided conversations](docs/conversational-planning.md).

## Private OpenAI session on Windows

After local setup, configure the model and monthly chat cap as described in the profile chat guide. With PostgreSQL running, use `npm.cmd run dev:openai` instead of `npm.cmd run dev`. Paste your key at the masked PowerShell prompt and press Enter. Gurr supplies it to the local development server for this session only. Stop the server with Ctrl+C. Keep the key out of chat, command arguments and synced files. Sending a hosted message can incur charges.

## Upgrading from Phase 1

With the development server stopped, use the [database upgrade steps](docs/ai-development-guide.md). The forward migration adds transaction IDs and account balances. Reseed the dedicated local demo database before opening the new overview.

## Start locally on Windows

Open PowerShell in this repository (`Financial-Assistant`). Use Node 24 LTS with npm, Git and native PostgreSQL. The script looks for PostgreSQL 19 in Program Files, then PATH. Set `$env:PG_BIN` to another PostgreSQL bin directory if needed. The first installation needs internet access.

```powershell
npm.cmd run setup
npm.cmd run agents:setup
npm.cmd run test:e2e
npm.cmd run dev
```

Open [localhost on port 3000](http://127.0.0.1:3000). Switch from Sara to Amir and expand **Visa alla belopp**. Expect twelve monthly rows and a PostgreSQL badge. The agent setup is independent of the app. If Superpowers is already connected in Codex, see [the tooling guide](docs/tooling.md) for the alternative command and sign-in steps.

The setup command installs packages, generates Prisma Client, starts a dedicated loopback-only PostgreSQL cluster on port 55432, writes a new ignored `.env` if missing, applies migrations, seeds the six demo IDs, verifies each row and runs checks. It uses `npm ci` with the lockfile. Repeating setup replaces transactions for those demo IDs. Keep this database dedicated to fictional data.

The cluster and generated password live under `%LOCALAPPDATA%\Sparrum\postgres`, outside OneDrive. Existing Windows services are left alone. Run `npm.cmd run db:stop` to stop this cluster. After restarting your computer run `npm.cmd run db:start` before `npm.cmd run dev`.

**Existing PostgreSQL** — Create a dedicated empty local database named `financial_assistant`. Copy `.env.example` to `.env` and set both URLs to that database before setup. Use its actual port and URL-encoded credentials. Port 55432 is reserved for the automated cluster. The app reads DATABASE_URL and Prisma migrations use DIRECT_URL.

**Preview without PostgreSQL** — With DATABASE_URL unset, run `npm.cmd install`, `npm.cmd run db:generate` and `npm.cmd run dev`. The preview renders the same generator in memory and labels itself **Förhandsvisning**. A configured database error will not silently switch to the preview.

## Development

| Command | Purpose |
| --- | --- |
| `npm test` | Offline ledger, SDK and evaluation tests with installed dependencies |
| `npm run eval` | Offline golden cases and reports in eval-reports/ |
| `npm run eval:report` | Print the latest comparison |
| `npm run check` | Lint, typecheck, unit tests and production build |
| `npm run test:e2e` | Browser smoke test on port 3100. Install Chromium with `npx playwright install chromium` if needed |
| `npm run db:migrate -- --name change_name` | Create and apply a local development migration. Follow with `npm run db:generate` |
| `npm run db:seed` and `npm run db:verify` | Recreate fixtures and check persisted records |
| `npm run graph` | Refresh the local Graphify code graph |

Inspect recent synthetic analyses at [/dev/ai](http://127.0.0.1:3000/dev/ai) in local development. Read the [architecture](docs/ai-architecture.md), [metrics](docs/financial-analysis.md), [prompt guide](docs/prompt-engineering.md) and [evaluation guide](docs/evaluations.md).

The [product brief](docs/product.md) describes the simulated users. The [AI roadmap](docs/ai.md) covers OpenAI, Anthropic, retrieval and evaluations. [Hosting notes](docs/hosting.md) cover Vercel and Supabase. Agent entry points are [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md), with [execution plans](PLANS.md) for larger changes.
