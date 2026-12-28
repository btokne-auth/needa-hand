import { runAttack } from "../../../lib/attacks.js";
import { JobError, certify, decide, doWork, finishJob, startJob, trustedRecords, tryAgent } from "../../../lib/job.js";

export const maxDuration = 60; // seconds, enough for a model and its backup

const MAX_BODY = 500_000; // characters

const caller = (request, instructions) => ({
  visitor: request.headers.get("x-forwarded-for") ?? "local",
  signal: request.signal,
  instructions, // what the visitor told their agents, or nothing
});

const ACTIONS = {
  check: ({ records }) => ({ count: trustedRecords(records).length }),
  start: ({ form, records }) => startJob(form, records),
  work: ({ room, role, messages, instructions }, request) => doWork(room, role, messages, caller(request, instructions)),
  certify: ({ agentId, records, instructions }, request) => certify(agentId, records, caller(request, instructions)),
  try: ({ agentId, emailId, instructions }, request) => tryAgent(agentId, emailId, caller(request, instructions)),
  attack: ({ name, records }) => runAttack(name, records),
  decide: ({ jobId, choice, records }) => decide(jobId, choice, records),
  finish: ({ room, messages, records }) => finishJob(room, messages, records),
};

export async function POST(request) {
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) throw new JobError("That request is too large.");
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      throw new JobError("That request isn't valid JSON.");
    }
    if (!Object.hasOwn(ACTIONS, body?.action)) throw new JobError("Unknown action.");
    return Response.json(await ACTIONS[body.action](body, request));
  } catch (error) {
    if (error instanceof JobError) return Response.json({ error: error.message }, { status: 400 });
    console.error(error);
    return Response.json({ error: "Something went wrong on the server. Please try again." }, { status: 500 });
  }
}
