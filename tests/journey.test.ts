import test from "node:test";
import assert from "node:assert/strict";
import { readPrompt, amount, duration } from "../src/lib/journey.ts";
import { extract } from "../src/lib/ai/journey.ts";

test("separates a monthly choice from salary, time and a total goal", () => {
  assert.deepEqual(readPrompt("Jag tjänar 25 000 kr och vill spara 1 200,50 kr i månaden i två år."), { monthly:120050, months:24 });
  assert.deepEqual(readPrompt("Spara 12 000 kr på 6 månader"), { target:1200000, months:6 });
  assert.deepEqual(readPrompt("I can save 500 SEK per month for 1 year"), { monthly:50000, months:12 });
});
test("does not convert missing, ambiguous or negative amounts into contributions", () => {
  for (const prompt of ["En resa", "Jag tjänar 30000 kr", "Jag kan inte spara 500 kr i månaden", "-100 kr", "500 eller 600 kr i månaden"])
    assert.equal(readPrompt(prompt).monthly, undefined);
  assert.equal(amount("0,25"),25);
  assert.equal(amount("100000001"),undefined);
  assert.equal(duration("601 månader"),undefined);
});

test("AI can select quoted values but cannot supply new amounts", async () => {
  const message = "För resan vill jag lägga undan 350,50 varje månad under två år.";
  const signal = new AbortController().signal;
  const answer = { monthly: "350,50", target: null, period: "två år" };
  assert.deepEqual(await extract(message, async ({context}) => {
    assert.deepEqual(JSON.parse(context), { message });
    return { data: answer };
  }, signal), { monthly: 35050, months: 24 });
  for (const monthly of ["500", "50", "-350"]) {
    await assert.rejects(extract(message, async () => ({
      data: { ...answer, monthly },
    }), signal), /Unsupported/);
  }
  await assert.rejects(extract(message, async () => { throw Error("timeout"); }, signal), /timeout/);
});
