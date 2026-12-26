import test from "node:test";
import assert from "node:assert/strict";
import { analyse } from "../src/lib/finance.ts";
import { ledger } from "../src/lib/demo.ts";
import { recoveryBasis, recover } from "../src/lib/recovery.ts";

const noel = analyse(ledger("noel"));
const basis = recoveryBasis(noel)!;
test("a model cannot move restaurant cuts into shopping or combine two categories", () => {
  const previous = {Shopping:400_000};
  assert.deepEqual(recover(basis,previous,"Dra ner på restauranger med 2000 kr","Shopping").cuts,
    {...previous,Utemat:200_000});
  assert.deepEqual(recover(basis,previous,"Minska streamingtjänster med 150 kr","uncertain").cuts,
    {...previous,Abonnemang:15_000});
  assert.deepEqual(recover(basis,previous,"Restauranger och resor 2000 kr","Resor").cuts,previous);
});
test("recovery follows a complete observed deficit, not a hardcoded name", () => {
  assert.equal(basis.gap, 632270);
  assert.equal(basis.budgets.Shopping, 1809662);
  assert.equal(recoveryBasis(analyse(ledger("amir"))), null);
  assert.equal(recoveryBasis(analyse(ledger("noel").slice(0, 100))), null);
  assert.equal(recoveryBasis({...noel,net:-1200})?.gap,100);
});
test("adjust one monthly cut, confirm, then reopen the plan", () => {
  const first = recover(basis, {}, "Shopping 4 000 kr");
  assert.equal(first.left,232270);
  const review = recover(basis, first.cuts, "Utemat 2500");
  assert.equal(review.left,-17730);
  assert.equal(review.confirmed,false);
  const plan = recover(basis,review.cuts,"Ja");
  assert.ok(plan.confirmed);
  assert.match(plan.text,/14.096,62/);
  const changed = recover(basis,plan.cuts,"Shopping 1000");
  assert.equal(changed.left,282270);
  assert.equal(changed.confirmed,false);
  assert.deepEqual(recover(basis,changed.cuts,"Börja om").cuts,{});
});
test("suggestions fit real category totals and invalid edits never change them", () => {
  const r = recover(basis, {}, "Föreslå");
  assert.ok(r.left<=0);
  for(const text of ["shopping -100","resor 500000","shopping 5%","shopping 100 eller 200","hyra 300","shopping och resor 2500","shopping 10 tusen"]) {
    assert.deepEqual(recover(basis,r.cuts,text).cuts,r.cuts);
  }
  assert.equal(recover(basis,{}, "Ja").confirmed,false);
});

test("a chosen cushion increases the target and a replacement split needs confirmation", () => {
  const first = recover(basis, {}, "Marginal 1000 kr");
  assert.equal(first.left,732270);
  const proposed = recover(basis,first.cuts,"Föreslå");
  assert.equal(proposed.cuts.margin,100000);
  assert.ok(proposed.left<=0);
  assert.match(proposed.text,/1\s00\d/);
  const changed = recover(basis,proposed.cuts,"Marginal 2000 kr");
  assert.ok(changed.left>0);
  assert.equal(changed.confirmed,false);
  assert.deepEqual(recover(basis,changed.cuts,"Sänk shopping till 5000 kr").cuts,changed.cuts);
});
