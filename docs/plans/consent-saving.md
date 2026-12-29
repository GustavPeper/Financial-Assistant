# Sparplan med samtycke · 2026-12-29

## Mål
Behåll startsidan och låt spararen välja en lokal kalkyl eller ett samtal med Gurr om User 1. Ingen lagring av samtal, inga bankkopplingar. Graphify visar att Journey kan behålla sitt lokala flöde och att historicalFit använder kassaflöden utan nya lån. Den äldre simuleringen fyller bufferten först, så den nya fördelningen behöver en separat beräkning.

## Arbetssteg
- [x] Samtycke och lokalt alternativ i Journey. Escape behåller frågan. Nej lämnar meddelandet i webbläsaren.
- [x] Fördelning i saving.ts. Med 5 000 kr per månad, 1 000 kr till bufferten, 10 000 kr kvar till buffertmålet och 40 000 kr till resan blir det tio månader.
- [x] Svenska samtal och budgetskydd i /api/journey/chat. OpenAI:s SDK testades med simulerad transport. Inga betalda anrop.
- [x] Granskat i 1440, 375 och 320 px. Testat fokus, omstart, avbrott, återgång till godkänd plan och två likadana belopp i samma svar.

## Avbrott
Behåll utkastet vid fel och erbjud nytt försök eller lokal plan. Ingen migrering krävs. Samtal och godkända planer försvinner vid omladdning.

## Resultat
Offline 2026-12-29. npm test gav 94 godkända. npm run eval, eval:planner och eval:assistant gav 14/14, 8/8 och 42/42. npm run test:e2e -- --workers=1 gav 17 godkända. Testet av sparade planer i äldre profilvyer hoppades över eftersom ingen separat testdatabas angavs. Kvaliteten i ett verkligt OpenAI-samtal återstår att granska med separat godkännande för betalda anrop.
