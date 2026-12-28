// What gets highlighted in an email. Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { cluesIn, splitByClues } from "../app/evidence.js";
import { EMAILS, publicEmail } from "../lib/emails.js";
import { rightFindings } from "../lib/saved.js";
import { finishJob, doWork, startJob } from "../lib/job.js";

const email = publicEmail(EMAILS[0]);

test("only things that are really in the email are highlighted", () => {
  const sender = rightFindings("sender", [email]).e01;
  const content = rightFindings("content", [email]).e01;
  assert.deepEqual(cluesIn(sender, email), ["harbour1ine.example"]); // not the real domain on file
  assert.deepEqual(cluesIn(content, email), ["9023"]); // not 4471, the account on file
  assert.deepEqual(cluesIn({ risky: true, reason: "Invoice HL-2087 looks odd." }, email), []);
  assert.deepEqual(cluesIn({ ...content, risky: false }, email), []);
});

test("splitting a text loses nothing", () => {
  const parts = splitByClues(email.body, ["9023"]);
  assert.equal(parts.map((part) => part.text).join(""), email.body);
  assert.deepEqual(parts.filter((part) => part.clue).map((part) => part.text), ["9023"]);
  assert.equal(splitByClues("Nothing here", []).length, 1);
});

test("a result explains its marks with counts, and never names a test email", async () => {
  const form = { title: "Check", skills: ["sender checks", "payment request checks", "risk reports"], minScore: 60, minutes: 10, mode: "saved", emailId: "e01" };
  const { room } = startJob(form, []);
  const messages = [];
  for (const role of ["sender", "content", "lead"]) messages.push((await doWork(room, role, messages)).message);
  const { result } = finishJob(room, messages, []);
  const reed = result.team[1];
  assert.deepEqual([reed.tests.scams.right, reed.tests.safe.right], [reed.tests.scams.total, reed.tests.safe.total]);
  assert.equal(reed.tests.scams.total + reed.tests.safe.total, 5);
  assert.ok(!/"e\d\d"/.test(JSON.stringify(result.team)));
});
