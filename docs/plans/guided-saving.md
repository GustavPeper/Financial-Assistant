# Guided saving · 2026-12-29

## Outcome and design
Replace the default dashboard with one decision per screen. A black star field, a small astronaut and a glowing horizon frame the requested English greeting. Continue in plain Swedish. Give beginners one prompt and an optional example. Review editable monthly savings and duration with a total. Approval reveals a month navigator with contributions, running totals and a concrete action. Keep the exercise in memory. No account access, returns or transactions.

## Starting point and milestones
Graphify identified src/app/Assistant.tsx and src/lib/plan.ts. The old homepage assumes a profile and the combined plan needs housing and risk data. Keep profile links working separately.
- [x] Tested prompt interpretation in tests/journey.test.ts with node --test. Use integer öre, quoted evidence and the existing server provider budget. Recover from unavailable models locally.
- [x] Tested the homepage in tests/journey.spec.ts with npm run test:e2e. Built the client wizard, artwork and mobile styles. Verified back, editing, approval, final month and missing amounts.
- [x] Inspected desktop and narrow screenshots and keyboard focus. Ran npm run check, offline evaluations, Graphify and git diff --check.

## Handoff
The homepage now skips profile loading. A 12,000 kr target over six months proposes 2,000 kr, changing to four months updates it to 3,000 kr. Without a stated amount the user supplies one. A missing duration defaults to an editable year. The local parser handles common phrases and cannot resolve every free-form request.

On 2026-12-29 npm run check passed including 86 tests and the production build. Offline planner and assistant probes passed 8/8 and 42/42. Checked 1440 and 390 px screenshots, plus a 320 px reduced-motion test. Live models and database persistence were outside this check. No schema changes.
