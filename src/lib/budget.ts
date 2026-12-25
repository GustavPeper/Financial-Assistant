import type { Context, Outline, Topic } from "./ai/interpret.ts";
import { money } from "./ai/evidence.ts";
import type { Draft } from "./dialogue.ts";
import { scenario, type History } from "./planning.ts";

export type Memory = {
  months?: number;
  bufferOre?: number;
  contributionOre?: number;
  recent: Topic[];
  fit: Context["fit"];
};

export function contextFor(goal: Draft, memory?: Memory): Context {
  return {
    horizon: memory?.months ?? goal.months ?? null,
    hasGoal: goal.targetOre !== undefined,
    hasBuffer: memory?.bufferOre !== undefined,
    recent: memory?.recent ?? [],
    fit: memory?.fit ?? "unknown",
  };
}

// A provider can order these facts, but only the ledger and draft supply values.
export function budgetReply(history: History, goal: Draft,
  example: Pick<Memory,"months" | "bufferOre" | "contributionOre">, previous: Memory | undefined, outline: Outline) {
  const {months, bufferOre, contributionOre} = example;
  const rows = history.months.filter(m => m.month.startsWith("2025-"));
  const balances = rows.map(m => m.remaining - m.borrowed);
  const known = rows.length === 12 && new Set(rows.map(m => m.month)).size === 12;
  const { targetOre, allocatedOre } = goal;
  const cost = (duration: number) => {
    const required = targetOre && allocatedOre !== undefined
      ? scenario(history, {targetOre, allocatedOre, months: duration}).requiredOre : 0;
    const extra = Math.ceil((bufferOre ?? 0) / duration);
    return {required, extra, total: required + extra};
  };
  const ready = !!months && !!targetOre && allocatedOre !== undefined;
  const {required, extra} = months ? cost(months) : {required:0, extra:0};
  const total = (contributionOre ?? required) + extra;
  const gap = ready && contributionOre !== undefined ? targetOre - allocatedOre - contributionOre * months : undefined;
  const covered = balances.filter(n => n >= total).length;
  const fit = !known || !ready ? "unknown" : covered === 12 ? "always" : covered ? "sometimes" : "never";
  const spending = Math.floor(rows.reduce((sum, m) => sum + m.income, 0) / 12) - total;
  const margin = Math.floor(balances.reduce((a,b) => a+b, 0) / 12) - total;
  const worst = Math.min(...balances) - total;
  const previousMonths = previous?.months ?? goal.months;
  const difference = ready && previousMonths && previousMonths !== months
    ? required + extra - cost(previousMonths).total : undefined;
  const trial = contributionOre === undefined ? "" :
    ` Du testar ${money(contributionOre)} per månad till målet.` +
    (gap === undefined ? "" : gap > 0 ? ` Då saknas ${money(gap)} vid måldatumet.` : " Det täcker målet.");
  const facts: Record<Topic, string> = {
    savings: ready ? `Sparmål: ${money(required)} per månad för att nå ${money(targetOre)} utan avkastning.` + trial +
      (bufferOre !== undefined ? ` Buffert: ${money(extra)} extra per månad. Totalt sparande: ${money(total)} per månad.` : "")
      : "Vi kan börja med vad som blev över innan vi bestämmer ett sparmål.",
    spending: !known ? "Uppgifter saknas för delar av 2025. Jag kan inte beräkna ett månadsutrymme för hela året." :
      (ready ? (spending >= 0
        ? `Med snittinkomsten 2025 återstår ${money(spending)} per månad till alla utgifter, inklusive boende och amorteringar.`
        : `Sparandet överstiger snittinkomsten 2025 med ${money(-spending)} per månad före utgifter.`) +
        ` Med dina faktiska utgifter hade sparandet rymts ${covered} av 12 månader utan nya lån.`
        : `Snittinkomsten 2025 var ${money(spending)} per månad. Jag räknar bort utgifter och amorteringar och tar inte med nya lån.`) +
      (margin < 0 ? ` I snitt hade det saknats ${money(-margin)} per månad.`
        : ` I snitt hade det blivit ${money(margin)} över per månad.`),
    risk: known ? (worst < 0
      ? `I den svagaste månaden 2025 hade det saknats ${money(-worst)}. Ett snitt döljer hur mycket som skiljer mellan månaderna.`
      : `I den svagaste månaden 2025 hade du haft ${money(worst)} kvar. Kommande utgifter kan se annorlunda ut.`) : "",
    compare: difference === undefined ? "" : `Jämfört med ${previousMonths} månader behöver du spara ` +
      (difference === 0 ? "samma månadsbelopp." : `${money(Math.abs(difference))} ${difference > 0 ? "mer" : "mindre"} per månad för samma mål.`),
    buffer: "För bufferten kan du multiplicera nödvändiga månadsutgifter med antalet månader du vill täcka. Dra av det du redan har i buffert.",
    investing: "ETF-köp ingår inte. Innan du jämför investeringar behöver du skilja på pengar du behöver snart och pengar du kan låta vara kvar om värdet faller. Jag väljer ingen fond eller fördelning.",
  };
  const requested = outline.topics;
  const topics = new Set<Topic>(requested);
  if (!previous || previous.months !== months || previous.bufferOre !== bufferOre ||
      previous.contributionOre !== contributionOre || !known || topics.has("compare")) {
    topics.add("savings");
    topics.add("spending");
  }
  if (difference !== undefined) topics.add("compare");
  if (previous?.bufferOre !== bufferOre) topics.add("buffer");
  if (fit === "never" || fit === "sometimes") topics.add("risk");
  const next = !targetOre ? "Hur mycket vill du ha sparat totalt? Skriv beloppet i kronor." :
    !months ? "När vill du nå målet? Skriv till exempel ”om två år”." :
    allocatedOre === undefined ? "Hur mycket har du redan avsatt för målet? Skriv 0 om du börjar från början." :
    outline.next === "risk" && !topics.has("risk") ? "Vill du se den svagaste månaden? Skriv ”Visa svagaste månaden”." :
    contributionOre !== undefined ? "Vill du prova ett annat belopp? Börja med ”Jag kan spara” och ange beloppet per månad." :
    bufferOre !== undefined ? "Vill du testa ett månadsbelopp? Fråga till exempel ”Och om jag bara kan spara 2 000 kr i månaden?”." :
    outline.next === "horizon" ? "Vill du jämföra med en annan tid? Fråga hur det ser ut med fler eller färre månader." :
    "Hur mycket saknas till en separat buffert? Prova till exempel ”Buffert 12 000 kr”.";
  const lines = [months ? `Räkneexempel för ${months} månader.${targetOre ? " Ditt mål är oförändrat." : ""}` : "Så här såg det ut 2025.",
    ...Array.from(topics, key => facts[key]), next];
  const memory: Memory = {...example, fit, recent:[...(previous?.recent ?? []), ...requested].slice(-8)};
  return {text:lines.filter(Boolean).join("\n\n"), memory, previewMonths:months};
}
