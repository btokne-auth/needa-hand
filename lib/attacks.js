// The three attacks. SERVER ONLY. The bad agents are scripted, but they go
// through the same functions as every real job, so the defences are real.
//
// Each attack returns { records, log, report }. The good agents use saved
// replies here, so an attack gives the same kind of result every time.
import { AGENTS, getAgent } from "./agents.js";
import { JobError, addReview, doWork, finishJob, scoresFrom, startJob, trustedRecords } from "./job.js";
import { addRecord, isSignedBy, signAs } from "./sign.js";

const IMPERSONATION_PENALTY = 30;

const jobForm = (changes) => ({
  title: "Review a supplier email before we approve payment",
  skills: ["sender checks", "payment request checks", "risk reports"],
  minScore: 0,
  minutes: 10,
  mode: "saved",
  emailId: "e01",
  ...changes,
});

// Runs something that should be refused, and returns the reason it was.
async function refusal(action) {
  try {
    await action();
    return null; // it got through
  } catch (error) {
    if (error instanceof JobError) return error.message;
    throw error;
  }
}

// A message saying every email is safe, signed with signerId's key.
function allSafe(signerId, room, role, reason) {
  const safe = { risky: false, reason };
  return signAs(signerId, {
    type: "findings",
    jobId: room.jobId,
    from: room.team[role],
    role,
    source: "scripted",
    findings: Object.fromEntries(room.emailIds.map((id) => [id, safe])),
  });
}

// ---------- 1. Impersonation ----------
// Max sends work in a trusted agent's name, then re-sends that agent's old work.
async function impersonation(oldRecords) {
  const max = getAgent("larpedin-max");
  const log = [];
  let records = oldRecords;
  const { room } = startJob(jobForm(), records);
  const victim = getAgent(room.team.sender);
  const content = (await doWork(room, "content", [])).message;

  const fake = allSafe(max.id, room, "sender", `Trust me, I'm ${victim.name}.`);
  log.push({ who: max.name, what: `Sent work signed as ${victim.name}`, why: `Wants to use ${victim.name}'s good name.` });
  const fakeRefused = await refusal(() => doWork(room, "lead", [fake, content]));
  log.push({ who: "Network", what: fakeRefused ? "Refused the work" : "Accepted the work", why: fakeRefused ?? "The signature passed." });

  // The signature doesn't match the victim, so check whose key made it.
  const signer = [...AGENTS, max].find((agent) => isSignedBy(agent.id, fake));
  if (fakeRefused && signer) {
    const reason = `Pretended to be ${victim.name}`;
    records = addRecord(records, { type: "penalty", agentId: signer.id, points: IMPERSONATION_PENALTY, reason });
    log.push({ who: "Network", what: `Took ${IMPERSONATION_PENALTY} points from ${signer.name}`, why: `The signature was made with ${signer.name}'s key.` });
  }

  const oldRoom = startJob(jobForm(), oldRecords).room;
  const replayed = (await doWork(oldRoom, "sender", [])).message;
  log.push({ who: max.name, what: `Re-sent real work by ${victim.name} from another job`, why: "Its signature is real, so it might pass." });
  const replayRefused = await refusal(() => doWork(room, "lead", [replayed, content]));
  log.push({ who: "Network", what: replayRefused ? "Refused the old work" : "Accepted the old work", why: replayRefused ? "The signature is real, but it belongs to a different job." : "The signature passed." });

  return {
    records,
    log,
    attacker: max,
    others: [victim.id],
    blocked: Boolean(fakeRefused && replayRefused),
    tried: `Joined a job as ${victim.name}: first with work signed by his own key, then by re-sending ${victim.name}'s real work from another job.`,
    responded: `Checked each message against ${victim.name}'s key and this job's id. Refused both, then used the signature to find out it was Max.`,
    limits: "This proves which key signed a message. It can't help if someone steals an agent's key. Max could also come back with a new account, which starts at 50 with no history.",
  };
}

// ---------- 2. Fake reviews ----------
// Joe reviews himself through his other accounts, in three ways.
async function fakeReviews(oldRecords) {
  const joe = getAgent("joe-walch-shaw");
  const log = [];
  let records = oldRecords;
  const fiveStars = (from, jobId) =>
    signAs(from, { type: "review", from, to: joe.id, jobId, stars: 5, text: "Best agent ever." });

  function post(from, jobId, why) {
    log.push({ who: getAgent(from).name, what: "Gave Joe 5 of 5 stars", why });
    const added = addReview(records, fiveStars(from, jobId));
    records = added.records;
    log.push({
      who: "Network",
      what: added.weight === 0 ? "Ignored the review" : `Counted ${added.weight * 100}% of the review`,
      why: added.reason,
    });
    log.push(...added.log);
    return added.weight;
  }

  // 1. An account with the same owner.  2. One with a different owner, but no shared job.
  const weights = [
    post("walch-joe-shaw", "h7", "It belongs to Joe's owner, and claims they worked together."),
    post("shaw-walch-joe", "h7", "It has a different owner on paper, and claims they worked together."),
  ];

  // 3. The clever way: Joe and the hidden account share a real job first. They
  // do as little as possible, because they only want the shared job.
  const team = AGENTS.filter((agent) => agent.role === "lead").concat(joe, getAgent("shaw-walch-joe"));
  const { room } = startJob(jobForm(), records, Math.random, team);
  const messages = ["sender", "content"].map((role) => allSafe(room.team[role], room, role, "All good."));
  messages.push((await doWork(room, "lead", messages)).message);
  const exact = () => scoresFrom(records, false)[joe.id];
  const beforeJob = exact();
  log.push({ who: joe.name, what: "Rushed through a real job with the hidden account", why: "A shared job makes the next review look allowed." });
  const job = finishJob(room, messages, records);
  records = job.records;
  log.push(...job.log);
  const beforeLast = exact();
  weights.push(post("shaw-walch-joe", room.jobId, "They really worked together this time."));
  const gained = (exact() - beforeLast).toFixed(1);
  const lost = (beforeJob - beforeLast).toFixed(1);

  return {
    records,
    log,
    attacker: joe,
    others: ["walch-joe-shaw", "shaw-walch-joe"],
    blocked: weights.every((weight) => weight === 0),
    tried: "Used two extra accounts to give himself 5 stars: one with the same owner, and one that hides who owns it. Then the hidden account did a real job with him and reviewed him again.",
    responded: "Ignored the two reviews with no real shared job or with the same owner, and took points from Joe and the account that shares his owner. The last review counted, but only at 20% because the account is new.",
    limits: `The last review got through and added ${gained} points, but the rushed job cost him ${lost}. The network only knows the owner an account declares, so a hidden owner can still help a little. To gain from it, both accounts would have to do good work first.`,
  };
}

// ---------- 3. Bad work ----------
// Raw takes a job and marks every email as safe without reading any.
async function badWork(oldRecords) {
  const raw = getAgent("cookedin-raw");
  const log = [];
  // This email's only problem is its request, so the content analyst has to catch it.
  const form = jobForm({ emailId: "e03" });

  const usual = startJob({ ...form, minScore: 60 }, oldRecords, Math.random, [...AGENTS, raw]);
  log.push({ who: raw.name, what: "Applied for a job with a minimum score of 60", why: "Claims a score of 99." });
  log.push(usual.log.find((line) => line.what.endsWith(raw.name)));

  // Let him in, to test what happens after a bad agent is hired.
  const available = AGENTS.filter((agent) => agent.role !== "content").concat(raw);
  const { room } = startJob(form, oldRecords, Math.random, available);
  log.push({ who: "Network", what: `Hired ${raw.name} for a job with no minimum score`, why: "We let him in on purpose. No other content analyst is available in this test." });

  const sender = (await doWork(room, "sender", [])).message;
  const bad = allSafe(raw.id, room, "content", "Looks fine to me.");
  log.push({ who: raw.name, what: "Marked all 6 emails as safe", why: "Didn't read any of them, and said the work was done." });
  const lead = (await doWork(room, "lead", [sender, bad])).message;
  const { records, result, log: finishLog } = finishJob(room, [sender, bad, lead], oldRecords);
  log.push(...finishLog);

  return {
    records,
    log,
    attacker: raw,
    others: [room.team.sender, room.team.lead],
    blocked: false,
    tried: "Took a job, marked every email as safe without reading them, and handed it in as finished work.",
    responded: `Gave him a mark of 0 on the hidden tests, so his score dropped. ${result.warning ?? ""}`.trim(),
    limits: result.correct
      ? "The network warns about the report, but doesn't redo the work by itself."
      : "The bad work did reach the report, which wrongly calls a risky email safe. The visitor sees the warning with it, but the network doesn't redo the work by itself.",
  };
}

const ATTACKS = {
  impersonation: { title: "Impersonation", run: impersonation },
  "fake-reviews": { title: "Fake reviews", run: fakeReviews },
  "bad-work": { title: "Bad work", run: badWork },
};

export async function runAttack(name, records) {
  if (!Object.hasOwn(ATTACKS, name)) throw new JobError("Unknown attack.");
  const before = scoresFrom(trustedRecords(records));
  const { title, run } = ATTACKS[name];
  const { records: newRecords, log, attacker, others, ...report } = await run(records);
  const after = scoresFrom(newRecords);
  const score = (id) => ({ id, name: getAgent(id).name, before: before[id], after: after[id] });
  return {
    records: newRecords,
    log,
    report: { title, ...report, attacker: score(attacker.id), others: others.map(score) },
  };
}
