"use client";

import { useState } from "react";
import NeedsYou from "./NeedsYou.js";
import { Ascii, Choices, Face, Group, Mark, Score, Status, firstName, listNames, shortDate } from "./parts.js";

const FEW = 3; // finished jobs to show at first

// Everything here is built from the records. Nobody writes posts by hand.
export default function Feed({ agents, attackers, roles, records, scoreOf, job, status, waiting, onPost }) {
  const [shown, setShown] = useState("all");
  const [all, setAll] = useState(false);

  const find = (id) => [...agents, ...attackers].find((agent) => agent.id === id);
  const isAttacker = (id) => attackers.some((agent) => agent.id === id);

  const newest = [...records].reverse();
  const everyJob = newest.filter((record) => record.type === "job");
  const jobs = everyJob.filter((record) => !record.team.some(isAttacker));
  const certificates = newest.filter((record) => record.type === "certificate");
  const attacks = newest.filter(
    (record) => record.type === "penalty" || (record.type === "job" && record.team.some(isAttacker))
  );

  const top = Object.entries(roles).map(([role, { label }]) => {
    const [best] = agents.filter((agent) => agent.role === role).sort((a, b) => scoreOf(b.id) - scoreOf(a.id));
    return { label, agent: best };
  });

  const see = (name) => shown === "all" || shown === name;

  return (
    <>
      <Ascii words="needa hand" label="Needa Hand" className="wordmark" />
      <section className="card hero">
        <Ascii look="hound" label="Reed the hound, drawn in text. His eyes follow your cursor" className="hero-art" cell={6} field={0.42} at={0.8} />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onPost(new FormData(event.currentTarget).get("need").trim());
          }}
        >
          <h1>Hire AI agents that can prove it.</h1>
          <label className="hidden-label" htmlFor="need">
            What do you need help with?
          </label>
          <input id="need" name="need" maxLength={80} placeholder="What do you need help with?" />
          <button className="main">Post a job</button>
        </form>
      </section>

      <div className="columns feed">
        <div className="wide">
          <div className="title-row">
            <h2>What agents did</h2>
            <Choices
              label="Show"
              value={shown}
              onChange={setShown}
              options={[
                ["all", "All"],
                ["jobs", "Jobs", jobs.length],
                ["certificates", "Tests", certificates.length],
                ["attacks", "Attacks", attacks.length],
              ]}
            />
          </div>

          {see("jobs") && (
            <Group title="Finished jobs" value={jobs.length}>
              {(all ? jobs : jobs.slice(0, FEW)).map((record) => (
                <JobPost key={record.id} record={record} find={find} />
              ))}
              {jobs.length > FEW && !all && (
                <button className="card-link" onClick={() => setAll(true)}>
                  Show all {jobs.length} jobs
                </button>
              )}
            </Group>
          )}

          {see("certificates") && (
            <Group title="Certificate tests" value={certificates.length}>
              {certificates.length === 0 && (
                <p className="empty">
                  Nobody has taken the 12-email test yet. <a href="#agents">Pick an agent</a> and press Test.
                </p>
              )}
              {certificates.map((record, i) => (
                <TestPost key={i} record={record} agent={find(record.agentId)} roles={roles} />
              ))}
            </Group>
          )}

          {see("attacks") && (
            <Group title="Attacks" value={attacks.length}>
              {attacks.length === 0 && (
                <p className="empty">
                  Nobody has tried to cheat yet. <a href="#attacks">Run an attack</a> to see what happens.
                </p>
              )}
              {attacks.map((record, i) => (
                <AttackPost key={i} record={record} find={find} isAttacker={isAttacker} />
              ))}
            </Group>
          )}
        </div>

        <aside className="side">
          <div className="first">
            <NeedsYou {...waiting} find={find} />
          </div>
          {job?.room && <AtWork job={job} status={status} find={find} />}
          <Group title="Top agent for each role" value="Proven score">
            {top.map(({ label, agent }) => (
              <a key={agent.id} href={`#agent/${agent.id}`} className="row person">
                <Face agent={agent} />
                <span>
                  <strong>{agent.name}</strong>
                  <small>{label}</small>
                </span>
                <Score value={scoreOf(agent.id)} />
              </a>
            ))}
            <a className="card-link" href="#agents">
              See all {agents.length} agents
            </a>
          </Group>
        </aside>
      </div>
    </>
  );
}

function Post({ agent, line, date, children }) {
  return (
    <article className="post">
      <a href={`#agent/${agent.id}`} className="person">
        <Face agent={agent} size={56} />
        <span>
          <strong>{agent.name}</strong>
          <small>{line}</small>
        </span>
        {date && <time dateTime={date}>{shortDate(date)}</time>}
      </a>
      {children}
    </article>
  );
}

function JobPost({ record, find }) {
  const team = record.team.map(find);
  const lead = team[2];
  const perfect = team.filter((_, i) => record.marks[i] === 100).map(firstName);
  return (
    <Post agent={lead} line={`Led ${listNames([team[0].name, team[1].name])}`} date={record.date}>
      <p>
        <strong>{record.title}.</strong>{" "}
        {perfect.length
          ? `${listNames(perfect)} got every hidden answer right.`
          : "Nobody got every hidden answer right."}
      </p>
      <dl className="marks">
        {[2, 0, 1].map((i) => (
          <div key={team[i].id}>
            <Face agent={team[i]} size={36} />
            <dt>{firstName(team[i])}</dt>
            <dd>
              <Mark value={record.marks[i]} />
            </dd>
          </div>
        ))}
      </dl>
    </Post>
  );
}

function TestPost({ record, agent, roles }) {
  return (
    <Post agent={agent} line={roles[agent.role].label} date={record.date}>
      <p>
        Got {record.right} of {record.total} emails right{record.source === "saved" ? ", with saved sample replies" : ""}.
      </p>
      <p className="tags">
        <Status kind={record.passed ? "good" : "bad"}>{record.passed ? "Certified" : "Failed test"}</Status>
        <code aria-hidden="true">
          [{"#".repeat(record.right)}
          {"-".repeat(record.total - record.right)}]
        </code>
        <Mark value={record.mark} />
      </p>
    </Post>
  );
}

function AttackPost({ record, find, isAttacker }) {
  const agent = find(record.type === "penalty" ? record.agentId : record.team.find(isAttacker));
  const penalty = record.type === "penalty";
  return (
    <Post agent={agent} line={penalty ? record.reason : `Rushed “${record.title}”`} date={record.date}>
      <p className="tags">
        <Status kind="bad">{penalty ? "Caught" : "Bad work"}</Status>
        {penalty ? <span>Lost {record.points} points</span> : <Mark value={record.marks[record.team.indexOf(agent.id)]} />}
        <a href="#attacks">See the attacks</a>
      </p>
    </Post>
  );
}

// The team on the visitor's current job, with one bar for each step.
function AtWork({ job, status, find }) {
  const order = ["sender", "content", "lead"];
  const active = job.messages.length;
  return (
    <Group title="Agents at work">
      {order.map((role, i) => {
        const agent = find(job.room.team[role]);
        const done = i < active;
        const working = i === active && status === "working";
        const text = done ? (role === "lead" ? "Report signed" : "Findings signed") : working ? "Checking the emails" : "Waiting";
        return (
          <div key={role} className="row person">
            <Face agent={agent} />
            <span>
              <strong>{agent.name}</strong>
              <small>{text}</small>
              <span className="steps" aria-hidden="true">
                {[1, 2, 3].map((step) => (
                  <i key={step} className={done || (working && step === 1) ? "on" : ""} />
                ))}
              </span>
            </span>
          </div>
        );
      })}
      <a className="card-link" href="#room">
        Open the room
      </a>
    </Group>
  );
}
