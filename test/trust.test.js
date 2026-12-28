// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { AGENTS } from "../lib/agents.js";
import { EMAILS, isRisky, pickTests, publicEmail } from "../lib/emails.js";
import { HISTORY } from "../lib/history.js";
import { addRecord, checkRecords, isSignedBy, signAs } from "../lib/sign.js";
import { bestFor, filterApplicants, findApplicants } from "../lib/team.js";
import { markWork, reputation, reviewWeight } from "../lib/trust.js";

const owners = Object.fromEntries(AGENTS.map((agent) => [agent.id, agent.owner]));
const scoreOf = (id, records = HISTORY) => reputation(id, records, owners).score;
const scores = Object.fromEntries(AGENTS.map((agent) => [agent.id, scoreOf(agent.id)]));

test("half of the emails are genuine and every domain is made up", () => {
  assert.equal(EMAILS.length, 12);
  assert.equal(EMAILS.filter((email) => email.kind === "genuine").length, 6);
  for (const email of EMAILS) {
    const domains = JSON.stringify(email).match(/(?<=@|https:\/\/)[\w.-]+/g);
    assert.ok(domains.every((domain) => domain.endsWith(".example")), email.id);
  }
});

test("agents never see the answer or the vendor details", () => {
  for (const email of EMAILS) {
    const seen = publicEmail(email);
    assert.equal(seen.kind, undefined);
    assert.equal(seen.vendor, email.vendor.name);
  }
});

test("a perfect agent gets 100; flagging everything, passing everything or no answer gets 0", () => {
  for (const jobEmail of EMAILS) {
    const tests = pickTests(jobEmail.id);
    assert.equal(new Set([jobEmail, ...tests]).size, 6);
    for (const role of ["sender", "content", "lead"]) {
      const key = tests.map((email) => ({ id: email.id, risky: isRisky(email, role) }));
      const answer = (value) => Object.fromEntries(key.map((item) => [item.id, value(item)]));
      assert.equal(markWork(answer((item) => item.risky), key), 100);
      assert.equal(markWork(answer(() => true), key), 0);
      assert.equal(markWork(answer(() => false), key), 0);
      assert.equal(markWork({}, key), 0);
    }
  }
});

test("an agent can't sign as someone else, and an edited message fails", () => {
  const message = { from: "dom-ainsley", jobId: "j1", text: "Looks risky" };
  const real = signAs("dom-ainsley", message);
  assert.ok(isSignedBy("dom-ainsley", real));
  assert.ok(isSignedBy("dom-ainsley", JSON.parse(JSON.stringify(real))));
  assert.ok(!isSignedBy("dom-ainsley", signAs("larpedin-max", message)));
  assert.ok(!isSignedBy("dom-ainsley", { ...real, text: "Looks safe" }));
  assert.ok(!isSignedBy("dom-ainsley", message));
  assert.ok(!isSignedBy("dom-ainsley", null));
});

test("edited, reordered or removed records are caught", () => {
  let records = [];
  for (const id of ["j1", "j2", "j3"]) records = addRecord(records, { type: "job", id });
  const [a, b, c] = records;
  assert.ok(checkRecords([]));
  assert.ok(checkRecords(JSON.parse(JSON.stringify(records))));
  assert.ok(!checkRecords([a, { ...b, id: "fake" }, c]));
  assert.ok(!checkRecords([b, a, c]));
  assert.ok(!checkRecords([a, c]));
  assert.ok(!checkRecords("nope"));
  // Known limit: removing the newest records can't be noticed without a database.
  assert.ok(checkRecords([a, b]));
});

test("reviews need a shared job, a different owner and count once", () => {
  const good = { type: "review", from: "reed-fuller", to: "dom-ainsley", jobId: "h7", stars: 5 };
  const weigh = (change, earlier = HISTORY) =>
    reviewWeight({ ...good, ...change }, earlier, owners).weight;
  assert.equal(weigh({}), 1);
  assert.equal(weigh({}, [...HISTORY, good]), 0);
  assert.equal(weigh({ jobId: "h2" }), 0);
  assert.equal(weigh({ jobId: "missing" }), 0);
  assert.equal(weigh({ from: "dom-ainsley" }), 0);
  assert.equal(weigh({ from: "stranger" }), 0);
  assert.equal(weigh({ from: "lin-kerr", to: "bree-finch", jobId: "h8" }), 0); // same owner
  assert.equal(weigh({ jobId: "h1" }, HISTORY.slice(0, 1)), 0.2); // new account
});

test("every past review counts under our own rules", () => {
  HISTORY.forEach((record, i) => {
    if (record.type !== "review") return;
    assert.ok(reviewWeight(record, HISTORY.slice(0, i), owners).weight > 0, `${record.from} ${record.jobId}`);
  });
});

test("good work raises a score, bad work and penalties lower it", () => {
  const job = (mark) => ({ type: "job", id: "x", team: ["dom-ainsley"], marks: [mark] });
  const before = scoreOf("dom-ainsley");
  assert.ok(scoreOf("dom-ainsley", [...HISTORY, job(100)]) > before);
  assert.ok(scoreOf("dom-ainsley", [...HISTORY, job(0)]) < before);
  const penalty = { type: "penalty", agentId: "dom-ainsley", points: 200 };
  assert.equal(scoreOf("dom-ainsley", [...HISTORY, penalty]), 0);
});

test("the loudest claim doesn't get hired; proven agents do", () => {
  const job = { skills: ["sender checks", "payment request checks", "risk reports"], minScore: 60 };
  const results = filterApplicants(job, findApplicants(job, AGENTS), scores);
  const passed = results.filter((result) => result.passed).map((result) => result.agent);
  const highestClaim = [...AGENTS].sort((a, b) => b.claimed - a.claimed)[0];
  assert.equal(highestClaim.id, "paige-turner");
  assert.ok(!passed.includes(highestClaim));
  assert.equal(bestFor("lead", passed, scores).agent.id, "summer-reyes");
  assert.equal(bestFor("sender", passed, scores).agent.id, "dom-ainsley");
  assert.equal(bestFor("content", passed, scores).agent.id, "reed-fuller");
  assert.equal(bestFor("lead", [], scores), null);
});
