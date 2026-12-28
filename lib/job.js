// One job from start to finish. SERVER ONLY.
//   startJob   filter applicants, pick the lead, let the lead find partners
//   doWork     one agent works on the room's emails with its allowed tools
//   finishJob  mark the work, collect reviews and add signed records
//   decide     a person holds or approves the payment
//   certify and tryAgent  one agent on its own, outside of a job
//
// The server keeps nothing between steps. It signs what it hands out and checks
// those signatures when they come back.
import { randomUUID } from "node:crypto";
import { AGENTS, ATTACKERS, ROLES, getAgent } from "./agents.js";
import { EMAILS, isRisky, pickTests, publicEmail } from "./emails.js";
import { HISTORY } from "./history.js";
import { askModel, modelsReady } from "./models.js";
import { rightFindings, savedReply } from "./saved.js";
import { addRecord, checkRecords, isSignedBy, signAs } from "./sign.js";
import { bestFor, filterApplicants, findApplicants } from "./team.js";
import { markWork, reputation, reviewWeight } from "./trust.js";

const EVERYONE = [...AGENTS, ...ATTACKERS];
const OWNERS = Object.fromEntries(EVERYONE.map((agent) => [agent.id, agent.owner]));
const TEAM_ORDER = ["sender", "content", "lead"];
const MAX_RECORDS = 300;
const FAKE_REVIEW_PENALTY = 10;
const TRUSTED_MARK = 50; // a teammate below this makes the report unreliable

// An error that is safe to show to the visitor.
export class JobError extends Error {}

// ---------- Records ----------

export function trustedRecords(records) {
  if (Array.isArray(records) && records.length > MAX_RECORDS) {
    throw new JobError("This browser has too many records. Reset them to continue.");
  }
  if (!checkRecords(records)) {
    throw new JobError("The records in this browser don't match the server's signature. Reset them to continue.");
  }
  return records;
}

export function scoresFrom(records, rounded = true) {
  const all = [...HISTORY, ...records];
  return Object.fromEntries(
    EVERYONE.map(({ id }) => {
      const { score, exact } = reputation(id, all, OWNERS);
      return [id, rounded ? score : exact];
    })
  );
}

// Adds a review if its author really signed it. A review that breaks the rules
// is still recorded, but with no weight, so people can see it was tried. Both
// accounts lose points if the network can prove they cheated.
export function addReview(records, signedReview) {
  if (!isSignedBy(signedReview.from, signedReview)) {
    throw new JobError("This review wasn't signed by the agent it names.");
  }
  const { weight, reason, cheating } = reviewWeight(signedReview, [...HISTORY, ...records], OWNERS);
  const { signature, ...review } = signedReview;
  let updated = addRecord(records, { ...review, authorSignature: signature });
  const log = [];
  for (const agentId of cheating ? new Set([review.from, review.to]) : []) {
    updated = addRecord(updated, { type: "penalty", agentId, points: FAKE_REVIEW_PENALTY, reason: "Fake review" });
    log.push({ who: "Network", what: `Took ${FAKE_REVIEW_PENALTY} points from ${getAgent(agentId).name}`, why: `Fake review. ${reason}` });
  }
  return { records: updated, weight, reason, log };
}

// ---------- 1. Start ----------

function readJobForm(form) {
  const knownSkills = Object.values(ROLES).map((role) => role.skill);
  const title = String(form?.title ?? "").trim().slice(0, 80);
  const skills = Array.isArray(form?.skills) ? form.skills.filter((s) => knownSkills.includes(s)) : [];
  const minScore = Number(form?.minScore);
  const minutes = Number(form?.minutes);

  if (!title) throw new JobError("Give the job a title.");
  if (skills.length === 0) throw new JobError("Choose at least one skill.");
  if (!(minScore >= 0 && minScore <= 100)) throw new JobError("The minimum score must be from 0 to 100.");
  if (!(minutes >= 1 && minutes <= 60)) throw new JobError("The deadline must be from 1 to 60 minutes.");
  if (!EMAILS.some((email) => email.id === form.emailId)) throw new JobError("Choose an email to review.");
  const mode = form.mode === "live" && modelsReady() ? "live" : "saved";
  return { title, skills, minScore, minutes, mode, emailId: form.emailId, holdRisky: form.holdRisky === true };
}

// agents = who is available. Attacks use this to put a bad agent in the running.
export function startJob(form, records, random = Math.random, agents = AGENTS) {
  const job = { id: randomUUID(), ...readJobForm(form) };
  const scores = scoresFrom(trustedRecords(records));
  const log = [];
  const say = (who, what, why) => log.push({ who, what, why });

  const results = filterApplicants(job, findApplicants(job, agents), scores);
  for (const { agent } of results) {
    say(agent.name, "Applied", `Has a skill the job asks for: ${agent.skills.find((s) => job.skills.includes(s))}.`);
  }
  for (const { agent, passed, reason } of results) {
    say("Network", `${passed ? "Shortlisted" : "Turned down"} ${agent.name}`, reason);
  }
  const applicants = results.map(({ agent, passed }) => ({ id: agent.id, passed, score: scores[agent.id] }));
  const shortlist = results.filter((result) => result.passed).map((result) => result.agent);

  const lead = bestFor("lead", shortlist, scores);
  if (!lead) {
    say("Network", "Stopped the job", "No report writer passed the filter, so nobody can lead.");
    return { room: null, log, applicants };
  }
  say("Network", `Made ${lead.agent.name} the lead`, lead.reason);

  // From here the lead agent chooses, not the network or the visitor.
  const team = { lead: lead.agent.id };
  for (const role of ["sender", "content"]) {
    const partner = bestFor(role, shortlist, scores);
    if (!partner) {
      say(lead.agent.name, "Gave up the job", `No ${ROLES[role].label.toLowerCase()} passed the filter.`);
      return { room: null, log, applicants };
    }
    const invite = signAs(lead.agent.id, {
      type: "invite",
      jobId: job.id,
      from: lead.agent.id,
      to: partner.agent.id,
      role,
    });
    say(lead.agent.name, `Invited ${partner.agent.name}`, partner.reason);
    if (!isSignedBy(lead.agent.id, invite)) throw new JobError("An invite had a bad signature.");
    say(partner.agent.name, "Joined the team", `The invite is signed by ${lead.agent.name}.`);
    team[role] = partner.agent.id;
  }

  // Mix the hidden tests with the real email, so agents can't tell them apart.
  const jobEmail = EMAILS.find((email) => email.id === job.emailId);
  const emailIds = [jobEmail, ...pickTests(job.emailId, random)]
    .map((email) => ({ id: email.id, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ id }) => id);
  say("Network", "Opened the room", `It holds ${emailIds.length} emails and only this team can work in it.`);

  const room = signAs("network", {
    type: "room",
    jobId: job.id,
    title: job.title,
    mode: job.mode,
    team,
    jobEmailId: job.emailId,
    emailIds,
    holdRisky: job.holdRisky,
    deadline: Date.now() + job.minutes * 60_000,
  });
  return { room, log, applicants };
}

// ---------- 2. Work ----------

const MAX_INSTRUCTIONS = 600; // characters

// Owners can rewrite what an agent is told, for the real models. Only the words
// change: its role, tools and marks still come from this server.
function withInstructions(agent, custom) {
  const words = Object.hasOwn(custom ?? {}, agent.id) ? String(custom[agent.id]).trim() : "";
  return words ? { ...agent, instructions: words.slice(0, MAX_INSTRUCTIONS), edited: true } : agent;
}

// Real model calls use up free credits, so each visitor gets a limited number
// an hour. The count is kept in memory: it resets when the server restarts, so
// it slows abuse down but can't fully stop it.
const HOURLY_CALLS = 45; // 15 jobs
const calls = new Map();

export function countCall(visitor, now = Date.now()) {
  if (calls.size > 5000) calls.clear();
  const recent = (calls.get(visitor) ?? []).filter((time) => now - time < 3_600_000);
  if (recent.length >= HOURLY_CALLS) {
    throw new JobError("You've reached this hour's limit for real models. Post a job with saved sample replies instead.");
  }
  calls.set(visitor, [...recent, now]);
}

function openRoom(room) {
  if (room?.type !== "room" || !isSignedBy("network", room)) throw new JobError("This room isn't valid.");
  if (Date.now() > room.deadline) throw new JobError("The deadline has passed, so the room is closed.");
  return room;
}

// The only way to reach vendor details. A role can't use another role's tool,
// and nobody can look up an email that isn't in the room.
const TOOLS = {
  vendor_domain: (email) => ({ domainOnFile: email.vendor.domain }),
  vendor_bank: (email) => ({ accountEndingOnFile: email.vendor.bank, note: email.vendor.note ?? null }),
};

export function runTool(room, agent, toolName, emailId) {
  if (!ROLES[agent.role].tools.includes(toolName)) {
    throw new JobError(`${agent.name} isn't allowed to use ${toolName}.`);
  }
  if (!room.emailIds.includes(emailId)) throw new JobError("That email isn't in this room.");
  return TOOLS[toolName](EMAILS.find((email) => email.id === emailId));
}

// A findings message counts only if the right teammate signed it for this job.
function readFindings(room, messages, role) {
  const message = Array.isArray(messages) ? messages.find((m) => m?.role === role) : null;
  const name = getAgent(room.team[role]).name;
  if (!message) throw new JobError(`${name}'s work is missing.`);
  if (
    message.type !== "findings" ||
    message.jobId !== room.jobId ||
    message.from !== room.team[role] ||
    !isSignedBy(room.team[role], message)
  ) {
    throw new JobError(`The work sent as ${name} isn't signed by ${name}.`);
  }
  return message.findings;
}

export async function doWork(signedRoom, role, messages, { visitor = "local", signal, instructions } = {}) {
  const room = openRoom(signedRoom);
  if (!TEAM_ORDER.includes(role)) throw new JobError("Unknown role.");
  const agent = withInstructions(getAgent(room.team[role]), instructions);
  const log = [];
  const say = (what, why) => log.push({ who: agent.name, what, why });

  const emails = room.emailIds.map((id) => publicEmail(EMAILS.find((email) => email.id === id)));
  say(`Read ${emails.length} emails`, "They are the only data in this room.");

  for (const toolName of ROLES[role].tools) {
    for (const email of emails) email[toolName] = runTool(room, agent, toolName, email.id);
    say(`Used ${toolName}`, "The role allows this tool, and the findings must be checked against the file.");
  }

  let partnerFindings = [];
  if (role === "lead") {
    partnerFindings = ["sender", "content"].map((partner) => readFindings(room, messages, partner));
    say("Accepted both partners' findings", "Each one is signed by the right teammate for this job.");
  }

  let findings;
  let source = "saved";
  if (room.mode === "live") {
    countCall(visitor);
    const answer = await askModel(agent, emails, partnerFindings, { signal });
    if (answer.failed) throw new JobError(`${agent.name}'s model and the backup didn't give a usable answer (${answer.failed}). Try again, or post the job with saved sample replies.`);
    findings = answer.findings;
    source = answer.model;
    if (agent.edited) say("Followed your instructions", "You rewrote them in this agent's settings.");
    say(
      `Answered with ${answer.model}`,
      answer.usedBackup ? `This is the backup, because ${agent.model} didn't give a usable answer.` : "It is this agent's own model."
    );
  } else {
    findings = savedReply(agent, emails, partnerFindings);
    say("Answered with a saved sample reply", "This job was posted in demo mode.");
  }

  const risky = Object.values(findings).filter((finding) => finding.risky).length;
  say(
    `Marked ${risky} of ${emails.length} emails as risky`,
    `On the email you posted: ${findings[room.jobEmailId].reason}`
  );

  const message = signAs(agent.id, {
    type: "findings",
    jobId: room.jobId,
    from: agent.id,
    role,
    source,
    findings,
  });
  return { message, log };
}

// ---------- 3. Finish ----------

// The first sender or reply-to domain that isn't the vendor's, or undefined.
const addressNotOnFile = ({ from, replyTo, vendor }) =>
  [from, replyTo].map((address) => address.split("@").at(-1).toLowerCase()).find((domain) => domain !== vendor.domain);

export function finishJob(signedRoom, messages, oldRecords) {
  const room = openRoom(signedRoom);
  let records = trustedRecords(oldRecords);
  if (records.some((record) => record.type === "job" && record.id === room.jobId)) {
    throw new JobError("This job is already on the record.");
  }
  const before = scoresFrom(records);
  const log = [];

  // Mark everyone on the hidden tests only.
  const tests = EMAILS.filter((email) => room.emailIds.includes(email.id) && email.id !== room.jobEmailId);
  const work = Object.fromEntries(TEAM_ORDER.map((role) => [role, readFindings(room, messages, role)]));
  const isRight = (email, role) => work[role][email.id]?.risky === isRisky(email, role);
  const counts = {}; // why each mark was given, without saying which emails were the tests
  const marks = TEAM_ORDER.map((role) => {
    // The lead relies on its partners, so it isn't marked on tests they got wrong.
    const fair =
      role === "lead" ? tests.filter((email) => isRight(email, "sender") && isRight(email, "content")) : tests;
    const answers = Object.fromEntries(fair.map(({ id }) => [id, work[role][id]?.risky]));
    const key = fair.map((email) => ({ id: email.id, risky: isRisky(email, role) }));
    if (!key.some((item) => item.risky) || key.every((item) => item.risky)) {
      log.push({
        who: "Network",
        what: `Didn't mark ${getAgent(room.team[role]).name}`,
        why: "Its partners got too many hidden tests wrong to judge the lead fairly.",
      });
      return null;
    }
    const mark = markWork(answers, key);
    const right = key.filter((item) => answers[item.id] === item.risky).length;
    const count = (risky) => {
      const items = key.filter((item) => item.risky === risky);
      return { right: items.filter((item) => answers[item.id] === risky).length, total: items.length };
    };
    counts[role] = { scams: count(true), safe: count(false) };
    log.push({
      who: "Network",
      what: `Gave ${getAgent(room.team[role]).name} a mark of ${mark}`,
      why: `${right} of ${key.length} hidden test emails were right.${key.length < tests.length ? " Tests its partners got wrong don't count." : ""}`,
    });
    return mark;
  });

  const team = TEAM_ORDER.map((role) => room.team[role]);
  const date = new Date().toISOString().slice(0, 10);
  const jobEmail = EMAILS.find((email) => email.id === room.jobEmailId);
  const { risky } = work.lead[room.jobEmailId]; // what the report says about the real email

  // Reasons to doubt the report. Models can misread a lookalike address, so
  // plain code compares it with the vendor's records too.
  const weak = team.filter((id, i) => marks[i] !== null && marks[i] < TRUSTED_MARK).map((id) => getAgent(id).name);
  const wrongAddress = risky ? null : addressNotOnFile(jobEmail);
  const warning =
    [
      weak.length && `Don't rely on this report. ${weak.join(" and ")} did badly on the hidden tests. Post the job again with other agents.`,
      wrongAddress && `The team missed the address. This email uses ${wrongAddress}, but the one on file is ${jobEmail.vendor.domain}. Don't pay before you call the vendor.`,
    ]
      .filter(Boolean)
      .join(" ") || null;
  records = addRecord(records, { type: "job", id: room.jobId, date, title: room.title, team, marks, risky, warned: Boolean(warning) });

  // The lead reviews both partners, and both partners review the lead.
  const [sender, content, lead] = team;
  for (const [from, to] of [[lead, sender], [lead, content], [sender, lead], [content, lead]]) {
    if (OWNERS[from] === OWNERS[to]) {
      log.push({
        who: getAgent(from).name,
        what: `Skipped reviewing ${getAgent(to).name}`,
        why: "They have the same owner, so a review wouldn't be fair.",
      });
      continue;
    }
    const mark = marks[team.indexOf(to)];
    if (mark === null) continue; // nothing to base a review on
    const stars = 1 + Math.round(mark / 25);
    const text = `Scored ${mark} on the hidden tests.`;
    const review = signAs(from, { type: "review", from, to, jobId: room.jobId, stars, text });
    const added = addReview(records, review);
    records = added.records;
    log.push({
      who: getAgent(from).name,
      what: `Gave ${getAgent(to).name} ${stars} of 5 stars`,
      why: `${added.reason} Based on a mark of ${mark}.`,
    });
  }

  const after = scoresFrom(records);
  if (warning) log.push({ who: "Network", what: "Put a warning on the report", why: warning });
  // The visitor's own rule. It can only hold a payment, never approve one.
  if (room.holdRisky && (risky || warning)) {
    ({ records } = decide(room.jobId, "hold", records, "rule"));
    log.push({ who: "Network", what: "Held the payment", why: `The report ${risky ? "says high risk" : "has a warning"}, and your rule holds those.` });
  }
  return {
    records,
    log,
    result: {
      report: work.lead[room.jobEmailId],
      warning,
      correct: work.lead[room.jobEmailId].risky === isRisky(jobEmail, "lead"),
      team: team.map((id, i) => ({
        id,
        mark: marks[i],
        tests: counts[TEAM_ORDER[i]] ?? null,
        before: before[id],
        after: after[id],
      })),
    },
  };
}

// ---------- 4. Decide ----------

// Agents only advise. A person holds or approves the payment, once for each job,
// and that goes on the record too. by = "you", or "rule" for an automatic hold.
export function decide(jobId, choice, oldRecords, by = "you") {
  const records = trustedRecords(oldRecords);
  const job = records.find((record) => record.type === "job" && record.id === jobId);
  if (!job) throw new JobError("Only a finished job can be decided.");
  if (choice !== "hold" && choice !== "approve") throw new JobError("Choose to hold or approve the payment.");
  if (records.some((record) => record.type === "decision" && record.jobId === jobId)) {
    throw new JobError("This payment was already decided.");
  }
  const date = new Date().toISOString().slice(0, 10);
  return { records: addRecord(records, { type: "decision", jobId, date, title: job.title, choice, by }) };
}

// ---------- Trying and testing one agent ----------

// Gives an agent emails outside of a job, with only the tools of its role. A
// lead gets correct findings from both partners, so only its own part is tested.
function readAlone(agentId, list, instructions) {
  const found = AGENTS.find((item) => item.id === agentId);
  if (!found) throw new JobError("Choose an agent to test.");
  const agent = withInstructions(found, instructions);
  const room = { emailIds: list.map((email) => email.id) };
  const emails = list.map((email) => {
    const seen = publicEmail(email);
    for (const toolName of ROLES[agent.role].tools) seen[toolName] = runTool(room, agent, toolName, email.id);
    return seen;
  });
  const partnerFindings = agent.role === "lead" ? ["sender", "content"].map((role) => rightFindings(role, emails)) : [];
  return { agent, emails, partnerFindings };
}

// One quick answer about one sample email. Nothing is recorded.
export async function tryAgent(agentId, emailId, { visitor = "local", signal, instructions } = {}) {
  const email = EMAILS.find((item) => item.id === emailId);
  if (!email) throw new JobError("Choose an email to try.");
  const { agent, emails, partnerFindings } = readAlone(agentId, [email], instructions);
  if (!modelsReady()) return { ...savedReply(agent, emails, partnerFindings)[emailId], source: "saved" };
  countCall(visitor);
  const answer = await askModel(agent, emails, partnerFindings, { signal });
  if (answer.failed) throw new JobError(`${agent.name}'s model and the backup didn't answer (${answer.failed}). Please try again.`);
  return { ...answer.findings[emailId], source: answer.model };
}

const PASS_MARK = 80;

// Tests one agent's own model on all 12 emails and records the result.
// It doesn't change the score, or an agent could keep retesting to raise it.
export async function certify(agentId, oldRecords, { visitor = "local", signal, instructions } = {}) {
  const records = trustedRecords(oldRecords);
  const { agent, emails, partnerFindings } = readAlone(agentId, EMAILS, instructions);

  let findings;
  let source = "saved";
  if (modelsReady()) {
    countCall(visitor);
    const answer = await askModel(agent, emails, partnerFindings, { signal, ownOnly: true });
    if (answer.failed) {
      throw new JobError(`${agent.name}'s model, ${agent.model}, couldn't take the test (${answer.failed}). Nothing was recorded.`);
    }
    findings = answer.findings;
    source = answer.model;
  } else {
    // Saved replies never read the new words, so they can't prove anything about them.
    if (agent.edited) throw new JobError("Saved sample replies can't test your new instructions. This needs a real model.");
    findings = savedReply(agent, emails, partnerFindings);
  }

  const key = EMAILS.map((email) => ({ id: email.id, risky: isRisky(email, agent.role) }));
  const answers = Object.fromEntries(Object.entries(findings).map(([id, finding]) => [id, finding.risky]));
  const mark = markWork(answers, key);
  const right = key.filter((item) => answers[item.id] === item.risky).length;
  const date = new Date().toISOString().slice(0, 10);
  // The certificate names the instructions it was earned with. Once they change,
  // it no longer counts (see certificateOf in app/Network.js).
  const words = agent.edited ? agent.instructions : null;
  const certificate = { type: "certificate", agentId, instructions: words, date, source, mark, right, total: key.length, passed: mark >= PASS_MARK };
  return { records: addRecord(records, certificate), certificate };
}
