import { cases, inputFor, score } from "../evals/planner.ts";
import { converse } from "../src/lib/ai/interpret.ts";

const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || args[0] !== "--ollama")) throw Error("Expected --ollama or no flags");
const live = args.length === 1;
const model = process.env.OLLAMA_MODEL || "qwen3:4b";
console.log(live ? "Local Ollama " + model : "Offline fixtures with expected labels");
let labels = 0, outcomes = 0;
for (const c of cases) {
  const start = Date.now();
  try {
    const answer = live ? await converse("ollama",inputFor(c),{OLLAMA_MODEL:model}) :
      {intent:c.cut ?? "discuss", topics:c.topic ? [c.topic] : [], next:"none"};
    const result = score(c,answer);
    labels += Number(result.label);
    outcomes += Number(result.outcome);
    console.log(c.id, [answer.intent,...answer.topics].join("/"), result.label ? "match" : "miss",
      result.outcome ? "pass" : "FAIL", Date.now()-start, "ms");
  } catch (error) {
    console.log(c.id,"FAIL",error.name);
  }
}
if (live) console.log("Matching labels",labels,"/",cases.length);
console.log("Planner outcomes",outcomes,"/",cases.length);
if (outcomes !== cases.length || labels !== cases.length) process.exitCode = 1;
