"use client";

import { useEffect, useState } from "react";
import { PALETTES } from "./ascii.js";
import { Decide } from "./NeedsYou.js";
import { cluesIn, splitByClues } from "./evidence.js";
import { Choices, Face, Group, Mark, RECORDS, Score, Status, Terminal, firstName } from "./parts.js";

const ORDER = ["sender", "content", "lead"];

const MESSAGES = {
  working: "Working.",
  stopped: "Stopped. Nothing was recorded.",
  failed: "A step failed. Nothing was recorded.",
  unfilled: "No team could be formed. Post it again with a lower score.",
  done: "Finished. Scores are updated.",
};

// One job, from the shortlist to the marks.
export default function Room({ job, status, log, result, error, agents, roles, emails, record, decision, locked, onDecide, onStop, onRetry }) {
  const find = (id) => agents.find((agent) => agent.id === id);
  const working = status === "working";
  const { form, room, messages, applicants = [] } = job;
  const passed = applicants.filter((item) => item.passed);
  const signed = messages.length;
  const email = emails.find((item) => item.id === form.emailId);

  // Which of the five steps is happening now.
  const now = status === "done" ? 5 : signed === 3 ? 3 : room ? 2 : 1;
  const steps = [
    ["Posted", `Lowest score ${form.minScore}`],
    ["Shortlisted", applicants.length ? `${passed.length} of ${applicants.length} agents` : ""],
    ["Working", `${signed} of 3 signed`],
    ["Checked", "5 hidden tests"],
    ["Reviewed", result ? "Scores updated" : ""],
  ];

  return (
    <div className="wide">
      <div className="title-row top-aligned">
        <div>
          <h1>{form.title}</h1>
          <div className="tags facts-line">
            <Pair label="Emails" value={room?.emailIds.length ?? 6} />
            <Pair label="Lowest score" value={form.minScore} />
            <Pair label="Answers" value={(room?.mode ?? form.mode) === "live" ? "real models" : "saved samples"} />
            {room && working && <TimeLeft deadline={room.deadline} />}
          </div>
        </div>
        {working ? (
          <button className="stop" onClick={onStop}>
            Stop
          </button>
        ) : (
          <a className="button" href="#jobs">
            Post another job
          </a>
        )}
      </div>

      <ol className="progress">
        {steps.map(([name, note], i) => (
          <li key={name} className={i < now ? "past" : i === now && working ? "now" : ""} aria-current={i === now && working ? "step" : undefined}>
            <code aria-hidden="true">{i < now ? "[x]" : i === now && working ? "[>]" : "[ ]"}</code> <strong>{name}</strong>
            <small>{note}</small>
          </li>
        ))}
      </ol>

      {/* The page already shows these, so only screen readers need the words. */}
      <p role="status" className={working || status === "done" || status === "failed" ? "hidden-label" : "notice"}>
        {MESSAGES[status]}
      </p>
      {status === "failed" && (
        <p role="alert" className="notice">
          {error} Nothing was recorded. <button onClick={onRetry}>Try again</button>
        </p>
      )}

      {room && <TeamMap room={room} messages={messages} working={working} result={result} find={find} roles={roles} />}
      {result && (
        <Report result={result}>{record && <Decide job={record} decision={decision} locked={locked} onDecide={onDecide} />}</Report>
      )}
      {result && <ScoreCards team={result.team} find={find} roles={roles} />}

      <div className="columns">
        <div className="wide">
          {signed > 0 && <Evidence email={email} room={room} messages={messages} find={find} roles={roles} />}
          <Activity log={log} agents={agents} />
        </div>
        <aside className="side">
          {applicants.length > 0 &&
            [
              ["Shortlisted", passed, `${form.minScore} or more`],
              ["Turned away", applicants.filter((item) => !item.passed), `Below ${form.minScore}`],
            ].map(([title, list, rule]) => (
              <Group key={title} title={title} value={rule}>
                {list.length === 0 && <p className="empty">Nobody.</p>}
                {list.map(({ id, score }) => (
                  <a key={id} href={`#agent/${id}`} className="row person">
                    <Face agent={find(id)} />
                    <span>
                      <strong>{find(id).name}</strong>
                      <small>
                        {roles[find(id).role].label}, claims {find(id).claimed}
                      </small>
                    </span>
                    <Score value={score} />
                  </a>
                ))}
              </Group>
            ))}
        </aside>
      </div>
    </div>
  );
}

const Pair = ({ label, value }) => (
  <span className="pair">
    <span>{label}</span>
    <code>{value}</code>
  </span>
);

function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function TimeLeft({ deadline }) {
  const seconds = Math.max(0, Math.round((deadline - useNow()) / 1000));
  return <Pair label="Time left" value={`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`} />;
}

// How long the current agent has been working, so a slow model doesn't look stuck.
function Seconds() {
  const [start] = useState(Date.now);
  return <code>{Math.max(0, Math.round((useNow() - start) / 1000))}s</code>;
}

// ---------- Team map ----------

// Work moves from left to right: a record, the one agent who may open it, the
// lead, the report. A light runs along a line only while something moves on it.
function TeamMap({ room, messages, working, result, find, roles }) {
  const active = working ? ORDER[messages.length] : null;
  const idle = <Status kind="none">{working ? "Waiting" : "Not done"}</Status>;
  const messageOf = (role) => messages.find((message) => message.role === role);
  const wire = (role) => (active === role ? "moving" : messageOf(role) ? "passed" : "");
  const person = (role) => (
    <Worker
      key={role}
      agent={find(room.team[role])}
      role={role === "lead" ? "Lead" : roles[role].label}
      message={messageOf(role)}
      active={active === role}
      idle={idle}
    />
  );

  return (
    <Group title="Team map" value={<Status kind="none">Locked to these three</Status>}>
      <div className="map">
        {["sender", "content"].map((role) => {
          const [tool] = roles[role].tools;
          const { name, sign } = RECORDS[tool];
          return (
            <div key={role} className={`branch ${role}`}>
              <div className={`node record ${active === role ? "active" : ""}`}>
                <span aria-hidden="true" className="sign">
                  {sign}
                </span>
                <span>
                  <strong>{name}</strong>
                  <small>Only {firstName(find(room.team[role]))}</small>
                </span>
              </div>
              <Wire state={wire(role)} />
              {person(role)}
              <Wire state={active === "lead" ? "moving" : messageOf("lead") ? "passed" : ""} bend={role === "sender" ? "down" : "up"} />
            </div>
          );
        })}
        {person("lead")}
        <Wire state={messageOf("lead") ? (result ? "passed" : working ? "moving" : "") : ""} />
        <div className={`node outcome ${result ? "active" : ""}`}>
          <small>Report</small>
          {result ? (
            <>
              <strong className={result.report.risky ? "low" : "fine"}>{result.report.risky ? "High risk" : "Low risk"}</strong>
              <small className={result.correct ? undefined : "low"}>{result.correct ? "Matches the answer key" : "Wrong, says the answer key"}</small>
            </>
          ) : (
            idle
          )}
        </div>
      </div>
    </Group>
  );
}

function Worker({ agent, role, message, active, idle }) {
  const model = message && (message.source === "saved" ? "saved sample" : message.source.split("/").at(-1));
  return (
    <a href={`#agent/${agent.id}`} className={`node worker ${active ? "active" : ""} ${message ? "ready" : ""}`}>
      <Face agent={agent} size={72} />
      <span>
        <strong>{agent.name}</strong>
        <small>{role}</small>
        {message && <Status kind="good">Signed</Status>}
        {active && (
          <Status kind="warn">
            {role === "Lead" ? "Writing" : "Checking"} <Seconds />
          </Status>
        )}
        {!message && !active && idle}
      </span>
      {model && <code className="model">{model}</code>}
    </a>
  );
}

function Wire({ state, bend }) {
  const path = { down: "M0 50C34 50 26 100 60 100", up: "M0 50C34 50 26 0 60 0" }[bend] ?? "M0 50H60";
  return (
    <svg className={`wire ${state}`} viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={path} />
      {state === "moving" && <path d={path} pathLength="120" className="beam" />}
    </svg>
  );
}

// ---------- Report and marks ----------

const Report = ({ result: { report, warning }, children }) => (
  <Group title="Report">
    {warning && (
      <p role="alert" className="warning">
        <strong>Warning.</strong> {warning}
      </p>
    )}
    <div className="verdict">
      <h2 className={report.risky ? "low" : "fine"}>{report.risky ? "High risk" : "Low risk"}</h2>
      <p>{report.reason}</p>
      <div>
        <small>Next step</small>
        <strong>{report.nextStep}</strong>
        {children}
      </div>
    </div>
  </Group>
);

// Why each agent got its mark, and what that did to its score.
const ScoreCards = ({ team, find, roles }) => (
  <section>
    <div className="group-name">
      <h2>Marks</h2>
    </div>
    <div className="score-cards">
      {team.map(({ id, mark, tests, before, after }) => {
        const agent = find(id);
        return (
          <article key={id} className="card score-card">
            <a href={`#agent/${id}`} className="person">
              <Face agent={agent} size={56} />
              <span>
                <strong>{agent.name}</strong>
                <small>{roles[agent.role].label}</small>
              </span>
              <Mark value={mark} />
            </a>
            {tests ? (
              <dl>
                <Tests label="Scams caught" {...tests.scams} />
                <Tests label="Safe ones passed" {...tests.safe} />
              </dl>
            ) : (
              <p className="quiet">Its partners got too many tests wrong to judge it fairly.</p>
            )}
            <Move before={before} after={after} />
          </article>
        );
      })}
    </div>
  </section>
);

// One square for each hidden test. A miss is an empty red one.
const Tests = ({ label, right, total }) => (
  <div>
    <dt>{label}</dt>
    <dd>
      <span className="squares" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <i key={i} className={i < right ? "hit" : "miss"} />
        ))}
      </span>
      {right} of {total}
    </dd>
  </div>
);

function Move({ before, after }) {
  const up = after >= before;
  return (
    <div className="move">
      <div className="spread">
        <small>Proven score</small>
        <span>
          <span className="quiet">{before} to</span> <Score value={after} />{" "}
          {after !== before && <Status kind={up ? "good" : "bad"}>{`${up ? "+" : ""}${after - before}`}</Status>}
        </span>
      </div>
      <svg className="score-bar" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 2H100" className="track" />
        <path d={`M0 2H${Math.min(before, after)}`} className="proven" />
        <path d={`M${Math.min(before, after)} 2H${Math.max(before, after)}`} className={up ? "gained" : "lost"} />
      </svg>
    </div>
  );
}

// ---------- What they found ----------

// The email on one side, the agents' comments on the other. What an agent points
// at is marked in its own colour, in both places.
function Evidence({ email, room, messages, find, roles }) {
  const comments = messages.map((message) => {
    const agent = find(message.from);
    const finding = message.findings[room.jobEmailId];
    // The lead repeats its partners, so only they mark the email.
    const clues = message.role === "lead" ? [] : cluesIn(finding, email);
    return { agent, message, finding, clues, color: PALETTES[agent.look][1] };
  });
  const colors = Object.fromEntries(comments.flatMap(({ clues, color }) => clues.map((clue) => [clue, color])));
  const marked = (text) =>
    splitByClues(text, Object.keys(colors)).map((part, i) =>
      part.clue ? (
        <mark key={i} style={{ "--ink": colors[part.clue] }}>
          {part.text}
        </mark>
      ) : (
        part.text
      )
    );

  return (
    <Group title="What they found" value={email.vendor}>
      <div className="evidence">
        <div className="mail">
          <h3>{email.subject}</h3>
          <dl>
            <div>
              <dt>From</dt>
              <dd>{marked(email.from)}</dd>
            </div>
            <div>
              <dt>Reply to</dt>
              <dd>{marked(email.replyTo)}</dd>
            </div>
          </dl>
          <p>{marked(email.body)}</p>
        </div>
        <ol className="thread">
          {comments.map(({ agent, message, finding }) => (
            <li key={message.role}>
              <Face agent={agent} />
              <div>
                <div className="spread">
                  <strong>{agent.name}</strong>
                  <Status kind={finding.risky ? "bad" : "good"}>{finding.risky ? "Risky" : "Safe"}</Status>
                </div>
                {roles[message.role].tools.map((tool) => (
                  <p key={tool} className="tool-step">
                    <span aria-hidden="true">[x]</span> Looked up {RECORDS[tool].name.toLowerCase()}
                  </p>
                ))}
                {message.role === "lead" && (
                  <p className="tool-step">
                    <span aria-hidden="true">[x]</span> Read both findings
                  </p>
                )}
                <p>{marked(finding.reason)}</p>
                <code title="The start of this agent's signature">signed {message.signature.slice(0, 10)}</code>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Group>
  );
}

// ---------- Activity ----------

// Sorts the log into the parts of a job, in the order they happened.
function phasesOf(log, agents) {
  const named = (text) => agents.filter((agent) => text.includes(agent.name));
  const phases = [];
  for (const line of log) {
    const worker = named(line.who)[0];
    const name =
      line.step === "stop" ? "Stopped"
      : line.what === "Held the payment" ? "Decision"
      : line.step === "finish" ? (line.who === "Network" ? "Marks" : "Reviews")
      : line.step !== "start" ? `${worker.name} worked`
      : line.what === "Applied" ? "Applications"
      : /^(Shortlisted|Turned down)/.test(line.what) ? "Shortlist"
      : "Team";
    let phase = phases.find((item) => item.name === name);
    if (!phase) phases.push((phase = { name, lines: [], faces: new Set() }));
    phase.lines.push(line);
    const kept = name === "Shortlist" ? (line.what.startsWith("Shortlisted") ? named(line.what) : []) : [...named(line.who), ...(name === "Marks" || name === "Team" ? named(line.what) : [])];
    kept.forEach((agent) => phase.faces.add(agent));
  }
  return phases;
}

function summaryOf({ name, lines }) {
  const count = (pattern) => lines.filter((line) => pattern.test(line.what)).length;
  if (name === "Applications") return `${lines.length} agents applied`;
  if (name === "Shortlist") return `${count(/^Shortlisted/)} passed, ${count(/^Turned down/)} turned away`;
  if (name === "Team") return lines.find((line) => /the lead$/.test(line.what))?.what ?? lines.at(-1).what;
  if (name === "Reviews") return `${count(/stars$/)} reviews`;
  if (name === "Marks") return `${count(/a mark of/)} agents marked`;
  return lines.at(-1).what;
}

function Activity({ log, agents }) {
  const [view, setView] = useState("steps");
  const phases = phasesOf(log, agents);
  return (
    <Group
      title="Activity"
      value={<Choices label="Show as" value={view} onChange={setView} options={[["steps", "Steps"], ["terminal", "Terminal"]]} />}
    >
      {view === "terminal" && <Terminal lines={log} />}
      {view === "steps" &&
        phases.map((phase) => (
          <details key={phase.name} className="phase">
            <summary>
              <code aria-hidden="true">[x]</code>
              <span>
                <strong>{phase.name}</strong>
                <small>{summaryOf(phase)}</small>
              </span>
              <span className="faces">
                {[...phase.faces].map((agent) => (
                  <Face key={agent.id} agent={agent} size={36} />
                  ))}
                </span>
              </summary>
              <ol>
                {phase.lines.map((line, n) => (
                  <li key={n}>
                    <strong>
                      {line.who}: {line.what}
                    </strong>
                    <small>{line.why}</small>
                  </li>
                ))}
              </ol>
            </details>
        ))}
    </Group>
  );
}
