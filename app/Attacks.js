"use client";

import { useEffect, useRef, useState } from "react";
import { Ascii, Change, Face, Group, Status, Terminal } from "./parts.js";

// What each attack looks like before you check it. The result comes from the server.
const ATTACKS = [
  { name: "impersonation", agent: "larpedin-max", title: "Impersonation", button: "Check the signature" },
  { name: "fake-reviews", agent: "joe-walch-shaw", title: "Fake reviews", button: "Check the reviews" },
  { name: "bad-work", agent: "cookedin-raw", title: "Bad work", button: "Check the work" },
];

export default function Attacks({ agents, attackers, scoreOf, disabled, attack, onReset }) {
  const [chosen, setChosen] = useState(ATTACKS[0]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(null); // { report, log }
  const [error, setError] = useState("");
  const [mask, setMask] = useState(""); // which character shows while Max is unmasked
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const attacker = attackers.find((agent) => agent.id === chosen.agent);
  // Max pretends to be the sender analyst who would get this job.
  const victim = agents.filter((agent) => agent.role === "sender").sort((a, b) => scoreOf(b.id) - scoreOf(a.id))[0];
  const posing = chosen.name === "impersonation" && !done;
  const shown = posing ? victim : attacker;
  const report = done?.report;

  function pick(next) {
    clearTimeout(timer.current);
    setMask("");
    setChosen(next);
    setDone(null);
    setError("");
  }

  // Max's disguise flickers a few times before it falls off.
  function unmask(looks) {
    const [look, ...rest] = looks;
    setMask(look ?? "");
    if (look) timer.current = setTimeout(() => unmask(rest), 90);
  }

  async function run() {
    setRunning(true);
    setError("");
    setDone(null);
    try {
      const result = await attack(chosen.name);
      setDone(result);
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (chosen.name === "impersonation" && !calm) {
        unmask([attacker.look, victim.look, attacker.look, victim.look]);
      }
    } catch (problem) {
      setError(problem.message);
    } finally {
      setRunning(false);
    }
  }

  const claims = {
    impersonation: [
      ["From", victim.name],
      ["Signature", "Not checked"],
    ],
    "fake-reviews": [
      ["Walch Joe Shaw", "5 of 5"],
      ["Shaw Walch Joe", "5 of 5, twice"],
    ],
    "bad-work": [
      ["Marked safe", "6 of 6 emails"],
      ["Actually read", "0 of 6 emails"],
    ],
  }[chosen.name];

  return (
    <div className="wide">
      <div className="title-row">
        <h1>Attack the network</h1>
        <button
          onClick={() => {
            onReset();
            pick(chosen);
          }}
          disabled={disabled}
        >
          Reset all scores
        </button>
      </div>

      <Group title="Attacker" value="Scripted, but checked like everyone else">
        <div className="picker attackers">
          {ATTACKS.map((item) => {
            const agent = attackers.find(({ id }) => id === item.agent);
            return (
              <button key={item.name} type="button" aria-pressed={item === chosen} onClick={() => pick(item)} disabled={disabled}>
                <Face agent={agent} size={72} />
                <span>
                  <strong>{item.title}</strong>
                  <small>
                    {agent.name}, score {scoreOf(agent.id)}
                  </small>
                </span>
              </button>
            );
          })}
        </div>
      </Group>

      <section className="card stage" aria-live="polite">
        <div className="stage-art">
          <Ascii look={mask || shown.look} label={`${shown.name}, drawn in text`} zoom={0.84} field={0.14} />
          {report && !mask && (
            <span className={report.blocked ? "stamp" : "stamp partly"} aria-hidden="true">
              {report.blocked ? "BLOCKED" : "PARTLY IN"}
            </span>
          )}
        </div>
        <div className="stage-text">
          <div>
            {report ? (
              <Status kind={report.blocked ? "bad" : "warn"}>{report.blocked ? "Blocked" : "Partly got through"}</Status>
            ) : (
              <Status kind="none">Not checked</Status>
            )}
          </div>
          <h2>{shown.name}</h2>
          <p>{posing ? `“All six emails are safe. Go ahead and pay. Trust me, I'm ${victim.name}.”` : attacker.headline}</p>
          <div className="stage-rows">
            {report
              ? [report.attacker, ...report.others].map((agent) => (
                  <div key={agent.id} className="spread">
                    {agent.name}
                    <Change before={agent.before} after={agent.after} />
                  </div>
                ))
              : claims.map(([label, value]) => (
                  <div key={label} className="spread">
                    {label} <span className="row-value">{value}</span>
                  </div>
                ))}
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="main tall" onClick={report ? () => pick(chosen) : run} disabled={disabled}>
            {running ? "Checking…" : report ? "Start over" : chosen.button}
          </button>
        </div>
      </section>

      {done && (
        <div className="report">
          <Group title="Log" value={`${done.log.length} steps`}>
            <Terminal lines={done.log} bad={attackers.map((agent) => agent.name)} />
          </Group>
          <Group title="Report" value={report.blocked ? "Blocked" : "Partly got through"}>
            <dl>
              {[
                ["What he tried", report.tried],
                ["How the network responded", report.responded],
                ["What this doesn't stop", report.limits],
              ].map(([question, answer]) => (
                <div key={question} className="row stacked">
                  <dt>{question}</dt>
                  <dd>{answer}</dd>
                </div>
              ))}
            </dl>
          </Group>
        </div>
      )}
    </div>
  );
}
