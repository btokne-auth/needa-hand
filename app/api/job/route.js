import { JobError, doWork, finishJob, startJob, trustedRecords } from "../../../lib/job.js";

const MAX_BODY = 500_000; // characters

const ACTIONS = {
  check: ({ records }) => ({ count: trustedRecords(records).length }),
  start: ({ form, records }) => startJob(form, records),
  work: ({ room, role, messages }) => doWork(room, role, messages),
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
    return Response.json(await ACTIONS[body.action](body));
  } catch (error) {
    if (error instanceof JobError) return Response.json({ error: error.message }, { status: 400 });
    console.error(error);
    return Response.json({ error: "Something went wrong on the server. Please try again." }, { status: 500 });
  }
}
