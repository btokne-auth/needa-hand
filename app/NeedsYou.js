"use client";

import { Face, Group, Status, firstName } from "./parts.js";

// Agents only advise, so these are the things that wait for a person.
export default function NeedsYou({ jobs, untested, failed, find, locked, onDecide, onTest }) {
  const waiting = jobs.length + untested.length + (failed ? 1 : 0);
  return (
    <Group title="Needs you" value={waiting ? `${waiting} waiting` : undefined}>
      {waiting === 0 && <p className="empty">Nothing is waiting for you.</p>}
      {failed && (
        <div className="row person">
          <span>
            <strong>{failed.form.title}</strong>
            <small>An agent didn't answer</small>
          </span>
          <a className="button" href="#room">
            Open
          </a>
        </div>
      )}
      {jobs.map((job) => (
        <div key={job.id} className="row wait">
          <div className="person">
            <Face agent={find(job.team[2])} />
            <span>
              <strong>{job.title}</strong>
              <small>
                {firstName(find(job.team[2]))} says <b className={job.risky ? "low" : "fine"}>{job.risky ? "High risk" : "Low risk"}</b>
                {job.warned && ", with a warning"}
              </small>
            </span>
          </div>
          <Decide job={job} locked={locked} onDecide={onDecide} />
        </div>
      ))}
      {untested.map((agent) => (
        <div key={agent.id} className="row person">
          <Face agent={agent} />
          <span>
            <strong>{agent.name}</strong>
            <small>New instructions, not tested</small>
          </span>
          <button disabled={locked} onClick={() => onTest(agent)}>
            Test
          </button>
        </div>
      ))}
    </Group>
  );
}

// The safer choice for this report is the white button.
export function Decide({ job, decision, locked, onDecide }) {
  const careful = job.risky || job.warned;
  if (decision) {
    const held = decision.choice === "hold";
    return (
      <p className="tags">
        <Status kind={held ? "warn" : "good"}>{held ? "Payment held" : "Payment approved"}</Status>
        <small>{decision.by === "rule" ? "by your rule" : "by you"}</small>
      </p>
    );
  }
  return (
    <div className="buttons">
      <button className={careful ? "main" : ""} disabled={locked} onClick={() => onDecide(job.id, "hold")}>
        Hold payment
      </button>
      <button className={careful ? "" : "main"} disabled={locked} onClick={() => onDecide(job.id, "approve")}>
        Approve{careful ? " anyway" : ""}
      </button>
    </div>
  );
}
