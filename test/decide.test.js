// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { decide, doWork, finishJob, startJob } from "../lib/job.js";
import { checkRecords } from "../lib/sign.js";

const form = {
  title: "Review a supplier email",
  skills: ["sender checks", "payment request checks", "risk reports"],
  minScore: 60,
  minutes: 10,
  emailId: "e01", // a scam
};

async function finish(changes) {
  const { room } = startJob({ ...form, ...changes }, []);
  const messages = [];
  for (const role of ["sender", "content", "lead"]) messages.push((await doWork(room, role, messages)).message);
  return { room, ...finishJob(room, messages, []) };
}

test("a person decides each payment once, and it goes on the record", async () => {
  const { room, records } = await finish({});
  assert.ok(!records.some((record) => record.type === "decision"));
  const decided = decide(room.jobId, "approve", records).records;
  assert.ok(checkRecords(decided));
  assert.equal(decided.at(-1).choice, "approve");
  assert.equal(decided.at(-1).by, "you");
  assert.throws(() => decide(room.jobId, "hold", decided), /already decided/);
  assert.throws(() => decide("other", "hold", records), /finished job/);
  assert.throws(() => decide(room.jobId, "pay", records), /hold or approve/);
  assert.throws(() => decide(room.jobId, "hold", [{ ...records[0], title: "x" }]), /signature/);
});

test("the rule holds a risky payment, and never decides a safe one", async () => {
  const risky = await finish({ holdRisky: true });
  assert.equal(risky.records.at(-1).type, "decision");
  assert.equal(risky.records.at(-1).choice, "hold");
  assert.equal(risky.records.at(-1).by, "rule");
  assert.ok(checkRecords(risky.records));
  const { EMAILS, isRisky } = await import("../lib/emails.js");
  const safe = await finish({ holdRisky: true, emailId: EMAILS.find((email) => !isRisky(email, "lead")).id });
  assert.equal(safe.result.report.risky, false);
  assert.ok(!safe.records.some((record) => record.type === "decision"));
});
