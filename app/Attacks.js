"use client";

import { useState } from "react";

const ATTACKS = [
  { name: "impersonation", agent: "larpedin-max", label: "Run impersonation", about: "Joins a job pretending to be a trusted agent." },
  { name: "fake-reviews", agent: "joe-walch-shaw", label: "Run fake reviews", about: "Uses extra accounts to give himself 5 stars." },
  { name: "bad-work", agent: "cookedin-raw", label: "Run bad work", about: "Marks every email as safe without reading it." },
];

// attack(name) asks the server to run one. onRecords gets the new records.
export default function Attacks({ attackers, scoreOf, disabled, attack, onRecords, onReset }) {
  const [running, setRunning] = useState("");
  const [done, setDone] = useState(null); // { report, log }
  const [error, setError] = useState("");

  async function run(name) {
    setRunning(name);
    setDone(null);
    setError("");
    try {
      const { records, report, log } = await attack(name);
      onRecords(records);
      setDone({ report, log });
    } catch (problem) {
      setError(problem.message);
    } finally {
      setRunning("");
    }
  }

  const report = done?.report;

  return (
    <section>
      <h2>Attack the network</h2>
      <p>
        These bad agents are scripted, and they go through the same checks as every job. New agents
        start at 50.
      </p>
      <ul className="attacks">
        {ATTACKS.map(({ name, agent, label, about }) => {
          const attacker = attackers.find((item) => item.id === agent);
          return (
            <li key={name}>
              <strong>{attacker.name}</strong>
              <br />
              {attacker.headline}
              <br />
              {about}
              <br />
              Claimed {attacker.claimed}, proven {scoreOf(agent)}
              <br />
              <button onClick={() => run(name)} disabled={disabled || running !== ""}>
                {running === name ? "Running…" : label}
              </button>
            </li>
          );
        })}
      </ul>
      <button
        onClick={() => {
          onReset();
          setDone(null);
        }}
        disabled={disabled || running !== ""}
      >
        Reset all scores
      </button>

      {error && <p role="alert">{error}</p>}

      {report && (
        <div role="status">
          <h3>
            {report.title}: {report.blocked ? "blocked" : "partly got through"}
          </h3>
          <dl>
            <dt>What {report.attacker.name} tried</dt>
            <dd>{report.tried}</dd>
            <dt>How the network responded</dt>
            <dd>{report.responded}</dd>
            <dt>What happened to the scores</dt>
            <dd>
              {[report.attacker, ...report.others].map((agent) => (
                <div key={agent.id}>
                  {agent.name}:{" "}
                  {agent.before === agent.after
                    ? `stayed at ${agent.after}`
                    : `${agent.before} to ${agent.after}`}
                </div>
              ))}
            </dd>
            <dt>What this doesn&apos;t stop</dt>
            <dd>{report.limits}</dd>
          </dl>
        </div>
      )}
      {done && (
        <>
          <h3>Attack log</h3>
          <ol className="log">
            {done.log.map((line, i) => (
              <li key={i}>
                <strong>{line.who}:</strong> {line.what}
                <br />
                Why: {line.why}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
