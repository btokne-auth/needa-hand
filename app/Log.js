"use client";

import { useState } from "react";
import { Choices, Face, Group, Mark, Score, firstName, listNames, shortDate } from "./parts.js";
import { reputation } from "../lib/trust.js";

// Every record behind the scores, newest first. Open one to see what it changed.
export default function Log({ agents, attackers, records, owners, onCheck }) {
  const [kind, setKind] = useState("all");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");

  const find = (id) => [...agents, ...attackers].find((agent) => agent.id === id);
  const signed = records.filter((record) => record.signature); // the sample history is in the code, unsigned
  const scoreAt = (id, count) => reputation(id, records.slice(0, count), owners).score;
  const lines = records.map((record, i) => ({ i, record, ...describe(record, find) })).reverse();
  const count = (name) => lines.filter((line) => line.kind === name).length;
  const words = text.toLowerCase().trim();
  const shown = lines.filter(
    (line) => (kind === "all" || line.kind === kind) && `${line.who} ${line.what} ${line.why}`.toLowerCase().includes(words)
  );

  async function check() {
    setNote("Checking…");
    try {
      const { count: total } = await onCheck(signed);
      setNote(`${total} of ${total} signatures match, and none is missing in between.`);
    } catch (problem) {
      setNote(problem.message);
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(signed, null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "needa-hand-log.json" }).click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="wide">
      <div className="title-row">
        <h1>Audit log</h1>
        <div className="buttons">
          <button disabled={!signed.length} onClick={download}>
            Export
          </button>
          <button className="main" disabled={!signed.length} onClick={check}>
            Check signatures
          </button>
        </div>
      </div>
      {note && (
        <p role="status" className="notice">
          {note}
        </p>
      )}
      <div className="toolbar">
        <Choices
          label="Show"
          value={kind}
          onChange={setKind}
          options={[
            ["all", "All", lines.length],
            ["jobs", "Jobs", count("jobs")],
            ["reviews", "Reviews", count("reviews")],
            ["tests", "Tests", count("tests")],
            ["caught", "Caught", count("caught")],
            ["you", "You", count("you")],
          ]}
        />
        <label className="hidden-label" htmlFor="find-log">
          Search the log
        </label>
        <input id="find-log" type="search" placeholder="Search the log" value={text} onChange={(event) => setText(event.target.value)} />
      </div>
      <Group title="Records" value={`${signed.length} signed, ${records.length - signed.length} sample history`}>
        {shown.length === 0 && <p className="empty">No records match.</p>}
        {shown.map((line) => (
          <Line key={line.i} line={line} find={find} scoreAt={scoreAt} />
        ))}
      </Group>
    </div>
  );
}

// Who did what, in plain words. touched = the agents whose score it can change.
function describe(record, find) {
  const name = (id) => find(id).name;
  switch (record.type) {
    case "job":
      return { kind: "jobs", face: record.team[2], who: name(record.team[2]), what: `led “${record.title}”`, why: `With ${listNames([name(record.team[0]), name(record.team[1])])}`, touched: record.team };
    case "review":
      return { kind: "reviews", face: record.from, who: name(record.from), what: `gave ${name(record.to)} ${record.stars} of 5 stars`, why: record.text, touched: [record.to] };
    case "certificate":
      return { kind: "tests", face: record.agentId, who: name(record.agentId), what: record.passed ? "passed the 12-email test" : "failed the 12-email test", why: `${record.right} of ${record.total} right`, touched: [] };
    case "penalty":
      return { kind: "caught", face: record.agentId, who: "Network", what: `took ${record.points} points from ${name(record.agentId)}`, why: record.reason, touched: [record.agentId] };
    default:
      return { kind: "you", who: record.by === "rule" ? "Your rule" : "You", what: record.choice === "hold" ? "held the payment" : "approved the payment", why: record.title, touched: [] };
  }
}

function Line({ line, find, scoreAt }) {
  const [open, setOpen] = useState(false); // old scores are only worked out for open lines
  const { i, record, face, who, what, why, touched } = line;
  return (
    <details className="phase log-line" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        {face ? <Face agent={find(face)} size={36} /> : <span aria-hidden="true" className="sign you">&gt;_</span>}
        <span>
          <span>
            <strong>{who}</strong> {what}
          </span>
          <small>{why}</small>
        </span>
        {record.date && <time dateTime={record.date}>{shortDate(record.date)}</time>}
      </summary>
      {open && (
        <div className="log-more">
          {touched.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Agent</th>
                  {record.marks && <th>Mark</th>}
                  <th>Score before</th>
                  <th>Score after</th>
                </tr>
              </thead>
              <tbody>
                {touched.map((id, n) => (
                  <tr key={id}>
                    <td>{firstName(find(id))}</td>
                    {record.marks && (
                      <td>
                        <Mark value={record.marks[n]} />
                      </td>
                    )}
                    <td className="quiet">{scoreAt(id, i)}</td>
                    <td>
                      <Score value={scoreAt(id, i + 1)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <dl>
            <div>
              <dt>Signature</dt>
              <dd>{record.signature ? <code>{record.signature.slice(0, 24)}</code> : "Sample history, not signed"}</dd>
            </div>
            {record.prev && (
              <div>
                <dt>Comes after</dt>
                <dd>
                  <code>{record.prev.slice(0, 24)}</code>
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </details>
  );
}
