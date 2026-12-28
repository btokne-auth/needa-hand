// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { AGENTS } from "../lib/agents.js";
import { runAttack } from "../lib/attacks.js";
import { addReview, scoresFrom, startJob } from "../lib/job.js";
import { checkRecords, signAs } from "../lib/sign.js";

const ROUNDS = 40; // hidden tests are random, so run each attack many times

test("impersonation: both tries are refused, Max pays and the victim doesn't", async () => {
  for (let i = 0; i < ROUNDS; i++) {
    const { report, records } = await runAttack("impersonation", []);
    assert.ok(report.blocked);
    assert.equal(report.attacker.after, 20);
    assert.equal(report.others[0].before, report.others[0].after);
    assert.ok(checkRecords(records));
  }
});

test("fake reviews: Joe always ends lower, and the report admits what got through", async () => {
  for (let i = 0; i < ROUNDS; i++) {
    const { report, records } = await runAttack("fake-reviews", []);
    assert.ok(report.attacker.after < report.attacker.before);
    assert.equal(report.blocked, false);
    assert.match(report.limits, /got through and added 0\.\d points/);
    assert.ok(checkRecords(records));
  }
});

test("bad work: Raw drops, the lead doesn't, and the report gets a warning", async () => {
  for (let i = 0; i < ROUNDS; i++) {
    const { report } = await runAttack("bad-work", []);
    const [, lead] = report.others;
    assert.ok(report.attacker.after < report.attacker.before);
    assert.ok(lead.after >= lead.before);
    assert.match(report.responded, /Don't rely on this report. Cookedin Raw/);
  }
});

test("attacks can run one after another, and good agents can still be hired", async () => {
  let records = [];
  for (let i = 0; i < 4; i++) {
    for (const name of ["impersonation", "fake-reviews", "bad-work"]) {
      records = (await runAttack(name, records)).records;
    }
  }
  const scores = scoresFrom(records);
  for (const id of ["larpedin-max", "joe-walch-shaw", "cookedin-raw"]) assert.ok(scores[id] < 30, id);
  const form = { title: "x", skills: ["risk reports", "sender checks", "payment request checks"], minScore: 0, minutes: 5, emailId: "e01" };
  assert.ok(Object.values(startJob(form, records).room.team).every((id) => AGENTS.some((agent) => agent.id === id)));
});

test("nobody can get a rival punished with a fake review", () => {
  const review = { type: "review", from: "shaw-walch-joe", to: "reed-fuller", jobId: "h7", stars: 5, text: "x" };
  const { records, weight } = addReview([], signAs("shaw-walch-joe", review));
  assert.equal(weight, 0);
  assert.equal(scoresFrom(records)["reed-fuller"], scoresFrom([])["reed-fuller"]);
});

test("unknown attacks and changed records are refused", async () => {
  await assert.rejects(runAttack("constructor", []), /Unknown attack/);
  await assert.rejects(runAttack("bad-work", [{ type: "job" }]), /don't match/);
});
