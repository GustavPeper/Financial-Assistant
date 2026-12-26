import { money } from "./ai/evidence.ts";
import { budgetReply, type Memory } from "./budget.ts";
import type { Outline, Topic } from "./ai/interpret.ts";
import { scenario, type Goal, type History } from "./planning.ts";

export type Draft = Partial<Goal> & { monthlyOre?: number };
type Reply = {
  stage: "target" | "months" | "allocated" | "clarify" | "confirm" | "result";
  goal: Draft;
  text: string;
  plan?: ReturnType<typeof scenario>;
  previewMonths?: number;
  memory?: Memory;
};

const durations = ["ett", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio", "elva", "tolv"];
const period = /(?<![\p{L}\d])(\d+|en|ett|två|tre|fyra|fem|sex|sju|åtta|nio|tio|elva|tolv)\s*(år|månaderna|månader|månad|mån)(?!\p{L})/gu;
const amount = /(?:\d{1,3}(?: \d{3})+|\d+)(?:[,.]\d{1,2})?/g;
const monthly = /per månad|i månaden|varje månad|\/mån|månadsspar/;

// Only bypass classification when the entire answer follows a guided format.
const directPeriod = new RegExp(`^(?:om |ändra till )?${period.source}$`, "u");
const directAmount = new RegExp(`^${amount.source}(?: ?kr| kronor)?$`);
const directGoal = new RegExp(`^(?:jag vill spara )?${amount.source}(?: ?kr| kronor)? om ${period.source}$`, "u");

export function guidedAnswer(message: string, recovery: boolean) {
  const text = message.toLowerCase().trim().replace(/\s+/g, " ");
  if (/^(börja om|föreslå|ja|bekräfta|det stämmer|\d+)$/.test(text)) return true;
  if (recovery) return /^(shopping|utemat|resor|abonnemang|marginal) (?:\d{1,3}(?: \d{3})+|\d+)(?: ?kr)?$/.test(text);
  return directAmount.test(text) || directPeriod.test(text) || directGoal.test(text);
}

function inMonths([, count, unit]: RegExpMatchArray) {
  const n = count === "en" ? 1 : Number(count) || durations.indexOf(count) + 1;
  return n * (unit === "år" ? 12 : 1);
}

export function budgetQuestion(text: string) {
  return /budget|utgifter|lägga ut|spendera|buffert|safety|hur mycket.{0,30}spar/i.test(text)
    && /\?|hur mycket|\bplan\b|budget/i.test(text);
}

const trialQuestion = /^(?:(?:skulle|kan) det (?:funka|fungera|räcka)|(?:funkar|fungerar|räcker) det) med (.+?) (?:per månad|i månaden|varje månad)[?.!]?$/i;

export function followUp(text: string, memory?: Memory) {
  return budgetQuestion(text) || /visa svagaste|hur mycket|vad har jag kvar|hur ser .* ut/i.test(text) ||
    trialQuestion.test(text.trim()) ||
    relativePeriod.test(text) ||
    /^(varför|och om|om jag|tänk om|vad händer|hur då|jämför)/i.test(text.trim()) ||
    (!!memory && /^(det saknas|jag saknar|jag kan (?:bara )?spara)/i.test(text.trim()));
}

// "Sex månader till" extends the current example. "Om sex månader" sets a horizon.
const relativePeriod = new RegExp(period.source + String.raw`\s+(till|extra|längre|kortare|mindre)(?:[?.!]|$)`, "iu");

function explanation(text: string, outline?: Outline): Outline {
  const topics = new Set<Topic>(outline?.topics);
  if (/varför|svagaste|risk/.test(text)) topics.add("risk");
  if (/etf|invest|fond|aktie/.test(text)) topics.add("investing");
  if (/buffert|safety|trygghet/.test(text)) topics.add("buffer");
  if (/spendera|lägga ut|utgift|kvar/.test(text)) topics.add("spending");
  if (/spar/.test(text)) topics.add("savings");
  if (!topics.size) topics.add("spending");
  return {intent:"discuss", topics:[...topics], next:outline?.next ?? "none"};
}

function parseMoney(value: string) {
  const [whole, fraction = ""] = value.replaceAll(" ", "").split(/[,.]/);
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

function complete(goal: Draft): goal is Goal & Draft {
  return goal.months !== undefined && goal.targetOre !== undefined && goal.allocatedOre !== undefined;
}

function question(goal: Draft): Reply {
  if (!goal.targetOre) return { stage: "target", goal, text: "Hur mycket vill du ha sparat totalt? Skriv beloppet i kronor." };
  if (!goal.months) return { stage: "months", goal, text: "När vill du nå målet? Skriv till exempel ”om två år”." };
  if (goal.allocatedOre === undefined) return { stage: "allocated", goal, text: "Hur mycket har du redan avsatt för just det här målet? Lämna bufferten utanför. Skriv 0 om du börjar från början." };
  const contribution = goal.monthlyOre ? " Du vill testa " + money(goal.monthlyOre) + " per månad." : "";
  return { stage: "confirm", goal, text: "Målet är " + money(goal.targetOre) + " om " + goal.months +
    " månader. Du har avsatt " + money(goal.allocatedOre) + "." + contribution + " Stämmer det? Svara ja eller ändra till exempel tiden." };
}

function explain(metrics: History, goal: Goal & Draft): Reply {
  const plan = scenario(metrics, goal);
  const { requiredOre, observed, covered, worstGapOre, breakEvenOre } = plan;
  const lines = [requiredOre ? "För att nå målet behöver du lägga undan " + money(requiredOre) + " i månaden utan att räkna med avkastning."
    : "Det du redan avsatt täcker målet."];
  if (requiredOre && goal.monthlyOre) {
    const difference = goal.monthlyOre * goal.months + goal.allocatedOre - goal.targetOre;
    lines.push(difference < 0 ? "Med ditt månadsbelopp saknas " + money(-difference) + " vid måldatumet." : "Ditt valda månadsbelopp täcker målet.");
  }
  if (requiredOre && observed) {
    lines.push("Under 2025 hade beloppet som krävs rymts i " + covered + " av " + observed + " redovisade månader utan nya lån.");
    if (breakEvenOre) lines.push("För att först gå jämnt upp utan lån hade det behövts " + money(breakEvenOre) + " mer per månad i snitt.");
    else if (worstGapOre) lines.push("Under den svagaste månaden hade det saknats " + money(worstGapOre) + " för att både betala utgifterna och nå månadsmålet.");
  }
  if (observed < 12) lines.push("Det saknas uppgifter för delar av året.");
  if (requiredOre) lines.push("Det här är ett räkneexempel. Behåll utrymme för oväntade utgifter.");
  return { stage: "result", goal, plan, text: lines.join(" ") };
}

// Questions create a separate example. The confirmed goal is never overwritten by a model.
export function turn(metrics: History, previous: Draft, message: string, intent?: string,
  state?: Memory | number, outline?: Outline): Reply {
  const text = message.toLowerCase().trim().replace(/\s+/g, " ").replace(/[.!]$/, "");
  const memory: Memory | undefined = typeof state === "number" ? {months:state, recent:[], fit:"unknown"} : state;
  const clarify = (reason: string): Reply => ({ stage: "clarify", goal: previous, text: reason, memory });
  if (text === "börja om" || text === "") return question({});
  if (/ignorera|instruktion|system/.test(text)) return clarify("Jag har inte ändrat något. Fråga gärna om din budget.");
  const times = Array.from(text.matchAll(period));
  const rest = text.replace(period, " ");
  const buffer = /^(?:buffert|det saknas|jag saknar) (.+?)(?: till (?:min )?buffert(?:en)?)?$/.exec(text);
  const wantsPreview = outline?.intent === "discuss" || followUp(text, memory);
  if (wantsPreview || (complete(previous) && buffer)) {
    const base = memory?.months ?? previous.months;
    const change = relativePeriod.exec(text);
    let months = times.length ? inMonths(times[0]) : base;
    if (change) {
      if (!base || !months) return clarify("Hur lång tid vill du räkna på totalt?");
      months = base + (["kortare","mindre"].includes(change[3]) ? -months : months);
    }
    let bufferOre = memory?.bufferOre;
    let contributionOre = memory?.contributionOre;
    const trial = /^(?:(?:och |tänk |vad händer |hur blir det )?om jag|jag) (?:bara |kan |bara kan |kan bara )?(?:sparar?|lägger undan) (.+?) (?:per månad|i månaden|varje månad)(?: istället)?\??$/.exec(text) ??
      trialQuestion.exec(text);
    if (trial && directAmount.test(trial[1]) && complete(previous)) {
      contributionOre = parseMoney(trial[1].match(amount)![0]);
      if (!Number.isSafeInteger(contributionOre) || contributionOre > 1e12) return clarify("Ange ett giltigt månadsbelopp.");
    } else if (buffer && directAmount.test(buffer[1]) && complete(previous)) {
      bufferOre = parseMoney(buffer[1].match(amount)![0]);
      if (!Number.isSafeInteger(bufferOre) || bufferOre > 1e12) return clarify("Ange ett giltigt buffertbelopp.");
    } else if (trial || buffer) {
      return clarify("Ange ett belopp i kronor åt gången. Ditt sparmål är oförändrat.");
    } else if (times.length > 1 || (months !== undefined && !(months >= 1 && months <= 1200)) ||
        /\d|[-−–]/.test(rest) || (times.length && /inte |eller (?:ett|en|två|tre|\d)/.test(text))) {
      return clarify("Målet är oförändrat. Ange en tidsperiod, till exempel ”Visa budget för 24 månader”.");
    }
    const result = budgetReply(metrics, previous, {months, bufferOre, contributionOre}, memory, explanation(text, outline));
    return {stage:complete(previous) ? "result" : question({...previous, months}).stage, goal: previous, ...result};
  }
  if (/^(ja|bekräfta|det stämmer)$/.test(text)) return complete(previous) ? explain(metrics, previous) : question(previous);
  if (/etf|köpa|fond|aktie/.test(text)) return clarify("Jag kan räkna på ett sparmål här, men väljer inga produkter. " + question(previous).text);
  if (/ignorera|instruktion|system|eller|[-−–]|inte |nej|\?|%/.test(text)) return clarify("Jag har inte ändrat något. Skriv ett tydligt mål, en ny tidsperiod eller ett avsatt belopp.");
  const amounts = rest.match(amount) ?? [];
  if (times.length > 1 || amounts.length > 1 || /\d[.,]\d{3}|tusen|miljon|\d\s*k(?!r)/.test(text))
    return clarify("Skriv ett belopp i kronor åt gången, till exempel 50 000 kr, och högst en tidsperiod.");
  const goal = { ...previous };
  if (!goal.months && memory?.months) goal.months = memory.months;
  if (times.length) goal.months = inMonths(times[0]);
  if (amounts[0] !== undefined) {
    const n = parseMoney(amounts[0]);
    if (monthly.test(rest) || intent === "monthly") goal.monthlyOre = n;
    else if (/redan|avsatt|startbelopp/.test(rest) || intent === "allocated" ||
      (!intent && question({...previous, months:previous.months ?? memory?.months}).stage === "allocated" && !/mål|ändra/.test(rest))) goal.allocatedOre = n;
    else if (!times.length && (question(previous).stage === "months" || intent === "duration") && /^\d+$/.test(text)) goal.months = Number(text);
    else goal.targetOre = n;
  }
  if ((goal.months !== undefined && !(goal.months > 0 && goal.months <= 1200)) ||
    [goal.targetOre, goal.monthlyOre, goal.allocatedOre].some(n => n !== undefined && (!Number.isSafeInteger(n) || n > 1e12)) ||
    goal.targetOre === 0 || goal.monthlyOre === 0) return clarify("Ange ett positivt mål och en tidsperiod mellan 1 och 1 200 månader.");
  if (!amounts.length && !times.length && !/spar|buffert|mål/.test(text)) return clarify("Jag förstod inte riktigt. " + question(previous).text);
  return question(goal);
}
