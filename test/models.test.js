// Run with: npm test. No real model is called: fetch is replaced with a fake.
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { getAgent } from "../lib/agents.js";
import { EMAILS, isRisky, publicEmail } from "../lib/emails.js";
import { countCall, doWork, finishJob, startJob } from "../lib/job.js";
import { buildMessages, readReply } from "../lib/models.js";

const realFetch = globalThis.fetch;
const realError = console.error;
const KEYS = ["META_NEEDA_HAND", "GROQ_NEEDA_HAND", "NVIDIA_NEEDA_HAND"];
const form = {
  title: "Review",
  skills: ["sender checks", "payment request checks", "risk reports"],
  minScore: 60,
  minutes: 10,
  mode: "live",
  emailId: "e01",
};

beforeEach(() => {
  for (const key of KEYS) process.env[key] = "test-key";
  console.error = () => {};
});
afterEach(() => {
  for (const key of KEYS) delete process.env[key];
  globalThis.fetch = realFetch;
  console.error = realError;
});

const reply = (content) => Response.json({ choices: [{ message: { content } }] });

// Answers every email correctly for the role that is asking.
function perfectReply(options) {
  const { messages } = JSON.parse(options.body);
  const role = /sender analyst/.test(messages[0].content) ? "sender" : /content analyst/.test(messages[0].content) ? "content" : "lead";
  const findings = JSON.parse(messages[1].content).emails.map(({ id }) => ({
    id,
    risky: isRisky(EMAILS.find((email) => email.id === id), role),
    reason: "Checked.",
    nextStep: "Next.",
  }));
  return reply(`Here you go:\n${JSON.stringify({ findings })}`);
}

test("a live job uses each agent's own model from start to finish", async () => {
  const used = [];
  globalThis.fetch = async (url, options) => {
    used.push(JSON.parse(options.body).model);
    return perfectReply(options);
  };
  const { room } = startJob(form, []);
  const messages = [];
  for (const role of ["sender", "content", "lead"]) messages.push((await doWork(room, role, messages)).message);
  assert.deepEqual(used, ["openai/gpt-oss-120b", "nvidia/nemotron-3.5-super-vl-120b-a12b", "muse-spark-1.3"]);
  assert.ok(finishJob(room, messages, []).result.team.every((member) => member.mark === 100));
});

test("the backup takes over after an error or an unclear reply", async () => {
  for (const bad of [new Response("no", { status: 429 }), reply("Sorry, I can't."), reply('{"findings": []}'), Response.json({})]) {
    let first = true;
    globalThis.fetch = async (url, options) => {
      if (!first) return perfectReply(options);
      first = false;
      return bad;
    };
    const { message, log } = await doWork(startJob(form, []).room, "sender", []);
    assert.equal(message.source, "muse-ember-1.1");
    assert.ok(log.some((line) => /backup/.test(line.why)));
  }
});

test("a model that refuses the thinking setting is asked again without it", async () => {
  globalThis.fetch = async (url, options) =>
    JSON.parse(options.body).reasoning_effort ? new Response("bad setting", { status: 400 }) : perfectReply(options);
  const { message } = await doWork(startJob(form, []).room, "sender", []);
  assert.equal(message.source, "openai/gpt-oss-120b");
});

test("if every model fails, the visitor gets a clear message", async () => {
  globalThis.fetch = async () => {
    throw new Error("network down");
  };
  await assert.rejects(doWork(startJob(form, []).room, "sender", []), /Try again/);
});

test("without keys, a live job falls back to demo mode", () => {
  for (const key of KEYS) delete process.env[key];
  assert.equal(startJob(form, []).room.mode, "saved");
});

test("models never get the answers, and only the lead gets partner findings", () => {
  const emails = EMAILS.map(publicEmail);
  const text = JSON.stringify(buildMessages(getAgent("dom-ainsley"), emails, []));
  assert.ok(!/"?kind/.test(text) && !text.includes("partnerFindings"));
  assert.ok(JSON.stringify(buildMessages(getAgent("summer-reyes"), emails, [{}])).includes("partnerFindings"));
});

test("a reply must answer clearly for every email", () => {
  const emails = [{ id: "e01" }];
  const read = (finding, role = "sender") => () => readReply(JSON.stringify({ findings: [finding] }), emails, role);
  const thinking = `<think>{maybe}</think>{"findings": [{"id": "e01", "risky": false, "reason": "x"}]}`;
  assert.equal(readReply(thinking, emails, "sender").e01.risky, false);
  assert.throws(read({ id: "e02", risky: true, reason: "x" }));
  assert.throws(read({ id: "e01", risky: "yes", reason: "x" }));
  assert.throws(read({ id: "e01", risky: true, reason: "x" }, "lead"));
  assert.deepEqual(read({ id: "e01", risky: true, reason: "x", extra: 1 })(), { e01: { risky: true, reason: "x" } });
});

test("each visitor has an hourly limit", () => {
  for (let i = 0; i < 45; i++) countCall("visitor-a", 1000);
  assert.throws(() => countCall("visitor-a", 1000), /limit/);
  countCall("visitor-b", 1000);
  countCall("visitor-a", 1000 + 3_600_000);
});
