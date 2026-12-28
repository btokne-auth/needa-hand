"use client";

import { useState } from "react";
import { Group } from "./parts.js";

// The job form, and the room once a job is posted. The job itself runs in Network.js.
export default function Jobs({ agents, roles, emails, live, title, job, status, log, result, error, locked, onPost, onStop, onRetry, onSearch }) {
  const [emailId, setEmailId] = useState(emails[0].id);
  const email = emails.find((item) => item.id === emailId);
  const nameOf = (id) => agents.find((agent) => agent.id === id).name;
  const working = status === "working";

  function post(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onPost({
      title: data.get("title"),
      skills: data.getAll("skills"),
      minScore: data.get("minScore"),
      minutes: data.get("minutes"),
      mode: data.get("mode"),
      emailId,
    });
  }

  return (
    <div className="narrow">
      {status !== "idle" && (
        <Group title="Room">
          <div className="padded">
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
            {working && <button className="stop" onClick={onStop}>Stop</button>}
            {status === "failed" && (
              <p role="alert">
                {error}{" "}
                <button onClick={onRetry}>Try again</button>
              </p>
            )}

            {result && (
              <>
                {result.warning && (
                  <p role="alert" className="notice">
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
          </div>
        </Group>
      )}

      <Group title="Post a job">
        <div className="padded">
          <form onSubmit={post}>
            <fieldset disabled={locked}>
              <label>
                Title
                <input
                  name="title"
                  required
                  maxLength={80}
                  defaultValue={title || "Review a supplier email before we approve payment"}
                />
              </label>
              <p>
                <button
                  type="button"
                  onClick={(event) => onSearch(event.currentTarget.form.elements.title.value)}
                >
                  See matching agents
                </button>
              </p>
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
              <button className="main">Post job</button>
            </fieldset>
          </form>
        </div>
      </Group>
    </div>
  );
}
