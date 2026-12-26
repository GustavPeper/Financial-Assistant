import type { Outline } from "../src/lib/ai/interpret.ts";
import { contextFor } from "../src/lib/budget.ts";
import { ledger } from "../src/lib/demo.ts";
import { turn } from "../src/lib/dialogue.ts";
import { analyse } from "../src/lib/finance.ts";
import { recover, recoveryBasis } from "../src/lib/recovery.ts";

const amir = analyse(ledger("amir"));
const noel = recoveryBasis(analyse(ledger("noel")))!;
const goal = {targetOre:6_000_000, months:24, allocatedOre:0};
const memory = turn(amir, goal, "Buffert 12 000 kr").memory!;

type Case = { id:string; message:string } & (
  | { topic: Outline["topics"][number]; expected: RegExp }
  | { cut: keyof typeof noel.budgets | "margin"; ore:number }
);
export const cases: Case[] = [
  {id:"shorter", message:"Och om jag bara har ett år?", topic:"compare", expected:/6\s000 kr per månad/},
  {id:"extend", message:"Vad händer om jag ger mig sex månader till?", topic:"compare", expected:/2\s400 kr per månad/},
  {id:"contribution", message:"Skulle det funka med 1 800 kr i månaden?", topic:"savings", expected:/16\s800 kr vid måldatumet/},
  {id:"explain", message:"Varför går det inte varje månad?", topic:"risk", expected:/svagaste månaden/},
  {id:"buffer", message:"Jag saknar 6 000 kr till bufferten", topic:"buffer", expected:/2\s750 kr per månad/},
  {id:"restaurants", message:"Jag vill dra ner på restauranger med 2 000 kr", cut:"Utemat", ore:200_000},
  {id:"subscriptions", message:"Jag kan minska mina streamingtjänster med 150 kr", cut:"Abonnemang", ore:15_000},
  {id:"margin", message:"Jag vill ha 500 kr över varje månad", cut:"margin", ore:50_000},
];

export function inputFor(c: Case) {
  return "topic" in c ? {stage:"result" as const, message:c.message, context:contextFor(goal, memory)}
    : {stage:"recovery" as const, message:c.message};
}

export function score(c: Case, answer: Outline) {
  if ("cut" in c) {
    const result = recover(noel, {}, c.message, answer.intent);
    return { label:answer.intent === c.cut, outcome:result.cuts[c.cut] === c.ore && !result.confirmed };
  }
  const result = turn(amir, goal, c.message, answer.intent, memory, answer.intent === "discuss" ? answer : undefined);
  return { label:answer.intent === "discuss" && answer.topics.includes(c.topic),
    outcome:result.goal === goal && result.stage === "result" && c.expected.test(result.text) };
}
