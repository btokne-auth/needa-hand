"use client";

import { useEffect, useState } from "react";
import { EmailDetails } from "./Jobs.js";
import { Change, Choices, Face, Group, Mark, RECORDS, Score, Status, Terminal, firstName } from "./parts.js";

const ORDER = ["sender", "content", "lead"];
const FEW = 6; // log lines to show at first

const MESSAGES = {
  working: "A real model can take up to a minute.",
  stopped: "Stopped. Nothing was recorded.",
  failed: "A step failed. Nothing was recorded.",
  unfilled: "No team could be formed. Post it again with a lower score.",
  done: "Finished. Scores are updated.",
};

// One job, from the shortlist to the marks.
export default function Room({ job, status, log, result, error, agents, roles, emails, onStop, onRetry }) {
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
    ["Shortlisted", applicants.length ? `${passed.length} of ${applicants.length} agents` : "Reading applications"],
    ["Working", `${signed} of 3 signed`],
    ["Checked", "Against hidden answers"],
    ["Reviewed", result ? "Scores updated" : "Scores update"],
  ];

  return (
    <>
      <div className="title-row top-aligned">
        <div>
          <h1>{form.title}</h1>
          <div className="tags facts-line">
            <Pair label="Emails" value={room?.emailIds.length ?? 6} />
            <Pair label="Lowest score" value={form.minScore} />
            {room && working && <TimeLeft deadline={room.deadline} />}
            <Pair label="Answers" value={(room?.mode ?? form.mode) === "live" ? "real models" : "saved samples"} />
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

      <p role="status" className="room-status">
        {MESSAGES[status]}
      </p>
      {status === "failed" && (
        <p role="alert" className="notice">
          {error} <button onClick={onRetry}>Try again</button>
        </p>
      )}

      <div className="columns">
        <div className="wide">
          {result && <Report result={result} find={find} />}
          {room && <TeamMap room={room} signed={signed} working={working} find={find} roles={roles} />}
          {signed > 0 && (
            <Group title="What they found" value={email.vendor}>
              {messages.map((message) => {
                const agent = find(message.from);
                const finding = message.findings[room.jobEmailId];
                const risky = Object.values(message.findings).filter((item) => item.risky).length;
                return (
                  <div key={message.role} className="row person finding">
                    <Face agent={agent} />
                    <span>
                      <strong>{agent.name}</strong>
                      <span>{finding.reason}</span>
                      <small>
                        Marked {risky} of {room.emailIds.length} emails as risky
                      </small>
                    </span>
                    <Status kind={finding.risky ? "bad" : "good"}>{finding.risky ? "Risky" : "Safe"}</Status>
                  </div>
                );
              })}
              <EmailDetails email={email} />
            </Group>
          )}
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
    </>
  );
}

const Pair = ({ label, value }) => (
  <span className="pair">
    <span>{label}</span>
    <code>{value}</code>
  </span>
);

function TimeLeft({ deadline }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.round((deadline - now) / 1000));
  return <Pair label="Time left" value={`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`} />;
}

function Report({ result, find }) {
  const { report, warning, correct, team } = result;
  return (
    <>
      <Group title="Report" value={<Status kind={report.risky ? "bad" : "good"}>{report.risky ? "High risk" : "Low risk"}</Status>}>
        {warning && (
          <p role="alert" className="row warning">
            <span>
              <strong>Warning.</strong> {warning}
            </span>
          </p>
        )}
        <p className="row about">{report.reason}</p>
        <div className="row">
          <span>Next step</span>
          <span className="row-value">{report.nextStep}</span>
        </div>
        <div className="row">
          <span>Answer key</span>
          <span className="row-value">{correct ? "The team got it right" : "Disagrees with this report"}</span>
        </div>
      </Group>
      <Group title="Marks">
        <div className="mark-row head" aria-hidden="true">
          <span>Agent</span>
          <span>Hidden tests</span>
          <span>New score</span>
        </div>
        {team.map((member) => (
          <div key={member.id} className="mark-row">
            <span className="person">
              <Face agent={find(member.id)} />
              <strong>{find(member.id).name}</strong>
            </span>
            <Mark value={member.mark} />
            <Change before={member.before} after={member.after} />
          </div>
        ))}
      </Group>
    </>
  );
}

// Who leads, who works for them, and the one record each partner can open.
// A light runs along a line only while something is really moving on it.
function TeamMap({ room, signed, working, find, roles }) {
  const state = (role) => {
    const i = ORDER.indexOf(role);
    if (i < signed) return ["good", "Signed"];
    if (i === signed && working) return ["warn", role === "lead" ? "Writing" : "Checking"];
    return ["none", "Waiting"];
  };
  const active = working ? ORDER[signed] : null;
  const lead = find(room.team.lead);

  return (
    <Group title="Team map" value="Only these three can enter">
      <div className="map">
        <Person agent={lead} role="Lead" state={state("lead")} />
        {["sender", "content"].map((role) => {
          const agent = find(room.team[role]);
          const [tool] = roles[role].tools;
          return (
            <div key={role} className={`branch ${role}`}>
              <Wire on={active === "lead"} bend={role === "sender" ? "down" : "up"} />
              <Person agent={agent} role={roles[role].label} state={state(role)} />
              <Wire on={active === role} />
              <div className="node">
                <span aria-hidden="true" className="sign">
                  {RECORDS[tool].sign}
                </span>
                <span>
                  <strong>{RECORDS[tool].name}</strong>
                  <small>Only {firstName(agent)}</small>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Group>
  );
}

const Person = ({ agent, role, state: [kind, text] }) => (
  <a href={`#agent/${agent.id}`} className={`node ${kind === "warn" ? "active" : ""}`}>
    <Face agent={agent} size={56} />
    <span>
      <strong>{agent.name}</strong>
      <small>{role}</small>
      <Status kind={kind}>{text}</Status>
    </span>
  </a>
);

// Drawn from right to left, because work moves toward the lead.
function Wire({ on, bend }) {
  const path = { down: "M60 50C26 50 34 100 0 100", up: "M60 50C26 50 34 0 0 0" }[bend] ?? "M60 50H0";
  return (
    <svg className="wire" viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={path} />
      {on && <path d={path} pathLength="120" className="beam" />}
    </svg>
  );
}

function Activity({ log, agents }) {
  const [view, setView] = useState("plain");
  const [all, setAll] = useState(false);
  const newest = log.toReversed();
  const named = (text) => agents.find((agent) => text.includes(agent.name));
  return (
    <Group
      title="Activity"
      value={<Choices label="Show as" value={view} onChange={setView} options={[["plain", "Plain"], ["terminal", "Terminal"]]} />}
    >
      {view === "terminal" ? (
        <Terminal lines={log} />
      ) : (
        <>
          {(all ? newest : newest.slice(0, FEW)).map((line, i) => {
            const from = named(line.who);
            const to = named(line.what);
            return (
              <div key={newest.length - i} className="row person event">
                <span className="faces">
                  {from ? <Face agent={from} size={36} /> : <span className="face face-36 network">{line.who === "You" ? "you" : "n_"}</span>}
                  {to && to !== from && <Face agent={to} size={36} />}
                </span>
                <span>
                  <strong>
                    {line.who}: {line.what}
                  </strong>
                  <small>{line.why}</small>
                </span>
              </div>
            );
          })}
          {log.length > FEW && !all && (
            <button className="card-link" onClick={() => setAll(true)}>
              Show all {log.length} steps
            </button>
          )}
        </>
      )}
    </Group>
  );
}
