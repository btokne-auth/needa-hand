// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { getAgent } from "../lib/agents.js";
import { EMAILS, isRisky } from "../lib/emails.js";
import { addReview, doWork, finishJob, runTool, startJob } from "../lib/job.js";
import { savedReply } from "../lib/saved.js";
import { checkRecords, signAs } from "../lib/sign.js";

const form = {
  title: "Review a supplier email",
  skills: ["sender checks", "payment request checks", "risk reports"],
  minScore: 60,
  minutes: 10,
  emailId: "e01",
};

async function work(room) {
  const messages = [];
  for (const role of ["sender", "content", "lead"]) {
    messages.push((await doWork(room, role, messages)).message);
  }
  return messages;
}

test("a job runs from start to finish and changes scores", async () => {
  const { room } = startJob(form, []);
  assert.deepEqual(room.team, { lead: "summer-reyes", sender: "dom-ainsley", content: "reed-fuller" });
  assert.equal(room.emailIds.length, 6);
  const { records, result, log } = finishJob(room, await work(room), []);
  assert.equal(records.length, 5); // one job and four reviews
  assert.ok(checkRecords(records));
  assert.ok(result.report.risky && result.correct);
  assert.ok(result.team.some((member) => member.after !== member.before));
  assert.ok(log.every((line) => line.who && line.what && line.why));
  assert.throws(() => finishJob(room, [], records), /already on the record/);
});

test("no team is formed when nobody has proven enough", () => {
  assert.equal(startJob({ ...form, minScore: 95 }, []).room, null);
  assert.equal(startJob({ ...form, skills: ["risk reports"] }, []).room, null);
});

test("bad job forms are refused", () => {
  for (const change of [{ title: " " }, { skills: [] }, { minScore: 101 }, { minScore: "x" }, { minutes: 0 }, { emailId: "e99" }]) {
    assert.throws(() => startJob({ ...form, ...change }, []));
  }
  assert.throws(() => startJob(undefined, []));
});

test("changed records and rooms are refused", async () => {
  const { room } = startJob(form, []);
  const { records } = finishJob(room, await work(room), []);
  const edited = records.map((record) => (record.marks ? { ...record, marks: [100, 100, 100] } : { ...record, stars: 5 }));
  edited[0].title = "Edited";
  assert.throws(() => startJob(form, edited), /don't match/);
  assert.throws(() => startJob(form, "nope"), /don't match/);
  await assert.rejects(doWork({ ...room, team: { ...room.team, sender: "lin-kerr" } }, "sender", []), /isn't valid/);
  await assert.rejects(doWork(null, "sender", []), /isn't valid/);
});

test("a closed room can't be used", async () => {
  const { signature, ...data } = startJob(form, []).room;
  const late = signAs("network", { ...data, deadline: Date.now() - 1 });
  await assert.rejects(doWork(late, "sender", []), /deadline/);
});

test("agents only get their own tools and this room's emails", () => {
  const { room } = startJob(form, []);
  const outside = EMAILS.find((email) => !room.emailIds.includes(email.id)).id;
  const dom = getAgent("dom-ainsley");
  assert.ok(runTool(room, dom, "vendor_domain", "e01").domainOnFile);
  assert.throws(() => runTool(room, dom, "vendor_bank", "e01"), /isn't allowed/);
  assert.throws(() => runTool(room, dom, "vendor_domain", outside), /isn't in this room/);
});

test("work signed by someone else, or for another job, is refused", async () => {
  const { room } = startJob(form, []);
  const messages = await work(room);
  const { signature, ...data } = messages[0];
  const faked = [signAs("larpedin-max", data), messages[1], messages[2]];
  await assert.rejects(doWork(room, "lead", faked), /isn't signed by Dom Ainsley/);
  assert.throws(() => finishJob(room, faked, []), /isn't signed by Dom Ainsley/);
  assert.throws(() => finishJob(startJob(form, []).room, messages, []), /isn't signed/);
  await assert.rejects(doWork(room, "lead", []), /missing/);
});

test("the lead isn't blamed for a partner's bad work, and the report gets a warning", async () => {
  const { room } = startJob({ ...form, emailId: "e03" }, []);
  const messages = await work(room);
  const { signature, ...data } = messages[1];
  const safe = Object.fromEntries(room.emailIds.map((id) => [id, { risky: false, reason: "Fine" }]));
  messages[1] = signAs("reed-fuller", { ...data, findings: safe });
  messages[2] = (await doWork(room, "lead", messages.slice(0, 2))).message;
  const { result } = finishJob(room, messages, []);
  const [, reed, summer] = result.team;
  assert.equal(reed.mark, 0);
  assert.ok(reed.after < reed.before);
  assert.ok(summer.mark === null || summer.mark === 100);
  assert.match(result.warning, /Reed Fuller/);
  assert.equal(result.correct, false);
});

test("a review must be signed by the agent it names", () => {
  const review = { type: "review", from: "reed-fuller", to: "dom-ainsley", jobId: "h7", stars: 5, text: "Good" };
  assert.throws(() => addReview([], signAs("larpedin-max", review)), /wasn't signed/);
  assert.equal(addReview([], signAs("reed-fuller", review)).weight, 1);
});

test("saved replies match the answer key, apart from the planned mistakes", () => {
  const wrong = (id) => {
    const agent = getAgent(id);
    const reply = savedReply(agent, EMAILS, []);
    return EMAILS.filter((email) => reply[email.id].risky !== isRisky(email, agent.role)).map((email) => email.id);
  };
  assert.deepEqual(wrong("dom-ainsley"), ["e05"]);
  assert.deepEqual(wrong("lin-kerr"), ["e01", "e05"]);
  assert.deepEqual(wrong("reed-fuller"), []);
  assert.equal(wrong("paige-turner").length, 8);
});
