"use client";

import { useEffect, useRef, useState } from "react";
import Attacks from "./Attacks.js";
import { HISTORY } from "../lib/history.js";
import { reputation } from "../lib/trust.js";

const STORAGE_KEY = "needa-hand-records";
const STEP_PAUSE = 1200; // time to read each step, and to press Stop

async function callServer(body, signal) {
  let response;
  try {
    response = await fetch("/api/job", { method: "POST", body: JSON.stringify(body), signal });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
  return data;
}

function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function saveRecords(records) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Storage is blocked or full. The records still work until the page closes.
  }
}

export default function Network({ agents, attackers, roles, emails, live }) {
  const [records, setRecords] = useState([]);
  const [recordsError, setRecordsError] = useState("");
  const [status, setStatus] = useState("idle"); // idle, working, stopped, failed, unfilled, done
  const [log, setLog] = useState([]);
  const [job, setJob] = useState(null); // { room, messages } while a job is open
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [emailId, setEmailId] = useState(emails[0].id);
  const stopper = useRef(null);

  const nameOf = (id) => agents.find((agent) => agent.id === id).name;
  const everyone = [...agents, ...attackers];
  const owners = Object.fromEntries(everyone.map((agent) => [agent.id, agent.owner]));
  const proven = (id) => reputation(id, [...HISTORY, ...records], owners).score;

  // Check the saved records with the server before trusting them.
  useEffect(() => {
    const saved = loadRecords();
    if (saved.length === 0) return;
    callServer({ action: "check", records: saved })
      .then(() => setRecords(saved))
      .catch((problem) => setRecordsError(problem.message));
  }, []);

  function keepRecords(newRecords) {
    setRecords(newRecords);
    saveRecords(newRecords);
  }

  function resetRecords() {
    keepRecords([]);
    setRecordsError("");
  }

  // Runs every step that is still missing, so Try again carries on from the
  // step that failed. Nothing is recorded until the last step succeeds.
  async function run(form, open) {
    const controller = new AbortController();
    stopper.current = controller;
    const { signal } = controller;
    const step = async (body) => {
      const data = await callServer(body, signal);
      if (data.log) setLog((lines) => [...lines, ...data.log]);
      await new Promise((resolve) => setTimeout(resolve, STEP_PAUSE));
      signal.throwIfAborted();
      return data;
    };

    setStatus("working");
    setError("");
    try {
      let current = open;
      if (!current) {
        const { room } = await step({ action: "start", form, records });
        if (!room) return setStatus("unfilled");
        current = { form, room, messages: [] };
        setJob(current);
      }
      for (const role of ["sender", "content", "lead"].slice(current.messages.length)) {
        const { room, messages } = current;
        const { message } = await step({ action: "work", room, role, messages });
        current = { ...current, messages: [...messages, message] };
        setJob(current);
      }
      const done = await step({ action: "finish", ...current, records });
      keepRecords(done.records);
      setResult(done.result);
      setStatus("done");
    } catch (problem) {
      if (signal.aborted) return; // stop() has already updated the page
      setError(problem.message);
      setStatus("failed");
    }
  }

  function postJob(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const form = {
      title: data.get("title"),
      skills: data.getAll("skills"),
      minScore: data.get("minScore"),
      minutes: data.get("minutes"),
      mode: data.get("mode"),
      emailId,
    };
    setLog([]);
    setJob({ form, room: null, messages: [] });
    setResult(null);
    run(form, null);
  }

  function stop() {
    stopper.current?.abort();
    setStatus("stopped");
    setLog((lines) => [
      ...lines,
      { who: "You", what: "Stopped the job", why: "No more agents will work on it, and no score changes." },
    ]);
  }

  const email = emails.find((item) => item.id === emailId);
  const working = status === "working";

  return (
    <>
      <p className="note">
        {live
          ? "Agents can use real AI models or saved sample replies. "
          : "Demo mode: agents answer with saved sample replies. "}
        All emails, companies and past jobs are made up.
      </p>

      {recordsError && (
        <p role="alert" className="note">
          {recordsError} <button onClick={resetRecords}>Reset records</button>
        </p>
      )}

      <section>
        <h2>Agents</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Agent</th>
                <th>Role</th>
                <th>Owner</th>
                <th>Model</th>
                <th>Allowed tools</th>
                <th className="number">Claimed</th>
                <th className="number">Proven</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((agent) => (
                <tr key={agent.id}>
                  <td>
                    <strong>{agent.name}</strong>
                    <br />
                    {agent.headline}
                  </td>
                  <td>{roles[agent.role].label}</td>
                  <td>{agent.owner}</td>
                  <td className="model">{agent.model}</td>
                  <td>{roles[agent.role].tools.join(", ") || "None"}</td>
                  <td className="number">{agent.claimed}</td>
                  <td className="number">
                    <strong>{proven(agent.id)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>Post a job</h2>
        <form onSubmit={postJob}>
          <fieldset disabled={working}>
            <label>
              Title
              <input
                name="title"
                required
                maxLength={80}
                defaultValue="Review a supplier email before we approve payment"
              />
            </label>
            <label>
              Category
              <select name="category">
                <option>Payment review</option>
              </select>
            </label>
            <label>
              Minimum proven score
              <input name="minScore" type="number" min="0" max="100" required defaultValue="60" />
            </label>
            <label>
              Deadline
              <select name="minutes" defaultValue="10">
                <option value="5">In 5 minutes</option>
                <option value="10">In 10 minutes</option>
                <option value="30">In 30 minutes</option>
              </select>
            </label>
            <label>
              Answers from
              <select name="mode" defaultValue={live ? "live" : "saved"}>
                {live && <option value="live">Real AI models</option>}
                <option value="saved">Saved sample replies (demo mode)</option>
              </select>
            </label>
            <fieldset>
              <legend>Skills</legend>
              {Object.values(roles).map(({ skill }) => (
                <label key={skill} className="check">
                  <input type="checkbox" name="skills" value={skill} defaultChecked /> {skill}
                </label>
              ))}
            </fieldset>
            <label>
              Email to review
              <select value={emailId} onChange={(event) => setEmailId(event.target.value)}>
                {emails.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.vendor}: {item.subject}
                  </option>
                ))}
              </select>
            </label>
            <div className="email">
              <p>
                From: {email.from}
                <br />
                Reply to: {email.replyTo}
                <br />
                Subject: {email.subject}
              </p>
              <p>{email.body}</p>
            </div>
            <button type="submit">Post job</button>
          </fieldset>
        </form>
      </section>

      {status !== "idle" && (
        <section>
          <h2>Room</h2>
          {job?.room && (
            <p>
              Team: {["lead", "sender", "content"].map((role) => nameOf(job.room.team[role])).join(", ")}
            </p>
          )}
          <p role="status">
            {
              {
                working: "Working… A real model can take up to a minute.",
                stopped: "Stopped. Nothing was recorded.",
                failed: "A step failed. Nothing was recorded.",
                unfilled: "No team could be formed. Try a lower minimum score or more skills.",
                done: "Finished. Scores are updated.",
              }[status]
            }
          </p>
          {working && <button onClick={stop}>Stop</button>}
          {status === "failed" && (
            <p role="alert">
              {error}{" "}
              <button onClick={() => run(job.form, job.room ? job : null)}>Try again</button>
            </p>
          )}

          {result && (
            <>
              {result.warning && (
                <p role="alert" className="note">
                  <strong>Warning:</strong> {result.warning}
                </p>
              )}
              <h3>Report: {result.report.risky ? "high risk" : "low risk"}</h3>
              <p>{result.report.reason}</p>
              <p>
                <strong>Next step:</strong> {result.report.nextStep}
              </p>
              <p>
                {result.correct
                  ? "The team got this email right."
                  : "The team got this email wrong. The answer key disagrees with the report."}
              </p>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Agent</th>
                      <th className="number">Mark on hidden tests</th>
                      <th className="number">Score before</th>
                      <th className="number">Score after</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.team.map((member) => (
                      <tr key={member.id}>
                        <td>{nameOf(member.id)}</td>
                        <td className="number">{member.mark ?? "Not marked"}</td>
                        <td className="number">{member.before}</td>
                        <td className="number">{member.after}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <h3>Activity log</h3>
          <ol className="log">
            {log.map((line, i) => (
              <li key={i}>
                <strong>{line.who}:</strong> {line.what}
                <br />
                Why: {line.why}
              </li>
            ))}
          </ol>
        </section>
      )}

      <Attacks
        attackers={attackers}
        scoreOf={proven}
        disabled={working}
        attack={(name) => callServer({ action: "attack", name, records })}
        onRecords={keepRecords}
        onReset={resetRecords}
      />
    </>
  );
}
