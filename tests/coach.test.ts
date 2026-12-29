import test from "node:test";
import assert from "node:assert/strict";
import { chatRequest, chatTurn, coachProposal } from "../src/lib/ai/coach.ts";
import { assistantProvider } from "../src/lib/ai/assistant-provider.ts";

const initial = { consent: true as const, message: "Jag vill spara 40 000 kr till en resa", draft: {}, recent: [] };
const signal = new AbortController().signal;
test("equal amounts require distinct complete quotes including zero", async () => {
  const pair = (message:string, quote:string) => chatTurn({...initial,message},
    async () => ({data:{language:"sv",text:"Tack.",preview:false,changes:[
      {field:"reserve",quote},{field:"bufferMonthly",quote},
    ]}}),signal);
  const result = await pair("Jag har 1 000 i buffert och vill spara 1 000 i bufferten varje månad.","1 000");
  assert.equal(result.draft.reserve,100000);
  assert.equal(result.draft.bufferMonthly,100000);
  await assert.rejects(pair("Jag har 11 000 kr och sparar 1 000","1 000"));
  await assert.rejects(pair("Jag har 0 kr","0"));
});
test("OpenAI transport carries the Swedish contract and handles an upcoming lump sum", async () => {
  const message = "Jag behöver 6 000 kr om tre månader. Jag har 10000 i buffert och vill nå 20000.";
  const data = { language:"sv", preview:false, text:"Då tar vi höjd för den utgiften.", changes:[
    {field:"upcoming",quote:"6 000"}, {field:"due",quote:"tre månader"},
    {field:"reserve",quote:"10000"}, {field:"bufferGoal",quote:"20000"},
  ] };
  const generate = assistantProvider("openai", {
    AI_LIVE_ENABLED:"true",OPENAI_MODEL:"test",OPENAI_API_KEY:"fake",
  }, async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    assert.equal(body.store, false);
    assert.match(body.instructions, /Swedish/);
    assert.equal(JSON.parse(body.input).recent[0].text, initial.message);
    return Response.json({status:"completed",output:[{type:"message",role:"assistant",
      content:[{type:"output_text",text:JSON.stringify(data),annotations:[]}]}]});
  }, coachProposal);
  const answer = await chatTurn({...initial,message,draft:{target:4000000},
    recent:[{role:"user",text:initial.message}]},generate,signal);
  assert.match(answer.text,/2\s000.*månaden/);
  assert.match(answer.text,/3\s000.*månaden/);
  assert.match(answer.text,/bufferten varje månad/);
  assert.equal(answer.draft.target,4000000);
  assert.equal(answer.plan, undefined);
});

test("an explicit zero is respected and a hypothetical never mutates the original", async () => {
  const draft = {upcoming:0,reserve:100000,bufferGoal:200000,monthly:200000,bufferMonthly:10000};
  const reply = await chatTurn({...initial,message:"Om jag lägger 0 i bufferten?",draft},
    async () => ({data:{language:"sv",text:"Så här skulle det se ut.",preview:true,changes:[{field:"bufferMonthly",quote:"0"}]}}),signal);
  assert.equal(reply.preview,true);
  assert.equal(reply.plan?.bufferMonthly,0);
  assert.equal(draft.bufferMonthly,10000);
});
test("requires explicit consent and rejects injected history", () => {
  for (const extra of [{ consent: false }, { consent: undefined }, { profile: "elin" }, { rows: [] }])
    assert.equal(chatRequest.safeParse({ ...initial, ...extra }).success, false);
  assert.throws(() => chatRequest.parse({ ...initial, message: "Mitt lösenord är hemligt" }));
});
test("guided fallback asks for missing amounts, accepts zero and remembers the chosen split", async () => {
  let answer = await chatTurn(initial, undefined, signal);
  assert.match(answer.text, /8\s141,86/);
  assert.match(answer.text, /utgifter/);
  assert.equal(answer.draft.target, 4000000);
  for (const message of ["Nej", "10000", "20000", "5000"]) {
    answer = await chatTurn({ ...initial, message, recent: [{role:"assistant", text:answer.text}], draft:answer.draft }, undefined, signal);
  }
  assert.match(answer.text, /Hur mycket.*bufferten varje månad/);
  assert.equal(answer.plan, undefined);
  const next = await chatTurn({ ...initial, draft:answer.draft, message:"1 000 kr", recent:[{role:"assistant",text:answer.text}] }, undefined, signal);
  assert.equal(next.plan?.bufferMonthly, 100000);
  assert.match(next.text, /4\s000/);
});
test("structured Swedish OpenAI turn receives only aggregates and validated changes", async () => {
  const change = { field: "target", quote:"40 000" };
  const proposal = { language:"sv", text:"Dina utgifter var i snitt {{expensesMean}}.", changes:[change], preview:false };
  const reply = await chatTurn(initial, async ({ system, context }) => {
    assert.match(system, /Swedish/);
    assert.doesNotMatch(context, /ICA Kvantum|merchant|description|Amir|Autogiro/i);
    assert.equal(JSON.parse(context).evidence.expensesMean, 2541814);
    return {data:proposal};
  }, signal);
  assert.match(reply.text, /25\s418,14/);
  assert.equal(reply.draft.target, 4000000);
  for (const invalid of [{ text:"500 kr" }, {text:"{{unknown}}"}, {language:"en"}, {changes:[{ ...change,quote:"400" }]}])
    await assert.rejects(chatTurn(initial, async () => ({data:{ ...proposal, ...invalid }}), signal));
  await assert.rejects(chatTurn(initial, async () => { throw Error("budget"); }, signal));
});
