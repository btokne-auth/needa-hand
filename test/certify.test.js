// Run with: npm test
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { AGENTS } from "../lib/agents.js";
import { certify, scoresFrom } from "../lib/job.js";
import { checkRecords } from "../lib/sign.js";
import { matchWords, rankMatches } from "../app/match.js";
import { ROLES } from "../lib/agents.js";

const realFetch = globalThis.fetch;
const realError = console.error;
afterEach(() => {
  delete process.env.NVIDIA_NEEDA_HAND;
  delete process.env.META_NEEDA_HAND;
  globalThis.fetch = realFetch;
  console.error = realError;
});

test("good agents pass, and flagging every email doesn't", async () => {
  const marks = {};
  for (const { id } of AGENTS) marks[id] = (await certify(id, [])).certificate;
  assert.ok(marks["reed-fuller"].passed && marks["summer-reyes"].passed);
  assert.equal(marks["paige-turner"].mark, 0);
  assert.ok(!marks["paige-turner"].passed && !marks["lin-kerr"].passed);
});

test("a certificate is signed, and retesting never changes the score", async () => {
  let records = [];
  for (let i = 0; i < 5; i++) records = (await certify("reed-fuller", records)).records;
  assert.ok(checkRecords(records));
  assert.deepEqual(scoresFrom(records), scoresFrom([]));
});

test("a failed model test never uses the backup and says why", async () => {
  process.env.NVIDIA_NEEDA_HAND = process.env.META_NEEDA_HAND = "test-key";
  console.error = () => {};
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return new Response("secret details", { status: 404 });
  };
  await assert.rejects(certify("lin-kerr", []), (error) => /error 404/.test(error.message) && !/secret/.test(error.message));
  assert.equal(calls, 1);
});

test("only real agents can be tested", async () => {
  await assert.rejects(certify("larpedin-max", []), /Choose an agent/);
});

test("a strong match with a bad record doesn't come first", () => {
  const scores = { paige: 24, reed: 82 };
  const ranked = rankMatches([{ id: "paige", match: 60 }, { id: "reed", match: 40 }], (id) => scores[id]);
  assert.equal(ranked[0].id, "reed");
});

test("the word search fallback ranks by shared words", () => {
  const scores = scoresFrom([]);
  const best = rankMatches(matchWords("bank details", AGENTS, ROLES), (id) => scores[id])[0];
  assert.equal(best.id, "reed-fuller");
  assert.ok(matchWords("??", AGENTS, ROLES).every(({ match }) => match === 0));
});
