"use client";

import { useState } from "react";
import { Group, Status } from "./parts.js";

// Asks the same email more than once and puts the answers side by side.
// attempts = [{ id, name, face?, ask(emailId), rows?, foot }]
// Nothing is recorded.
export default function Compare({ title, attempts, emails }) {
  const [emailId, setEmailId] = useState(emails[0].id);
  const [answers, setAnswers] = useState({}); // { attemptId: { waiting } or { error } or an answer }
  const busy = Object.values(answers).some((answer) => answer.waiting);

  function ask(event) {
    event.preventDefault();
    setAnswers(Object.fromEntries(attempts.map(({ id }) => [id, { waiting: true }])));
    for (const attempt of attempts) {
      const start = Date.now();
      attempt
        .ask(emailId)
        .then((answer) => ({ ...answer, seconds: ((Date.now() - start) / 1000).toFixed(1) }))
        .catch((problem) => ({ error: problem.message }))
        .then((answer) => setAnswers((all) => ({ ...all, [attempt.id]: answer })));
    }
  }

  return (
    <Group title={title}>
      <form className="ask alone-ask" onSubmit={ask}>
        <label className="hidden-label" htmlFor="compare-email">
          Email to compare on
        </label>
        <select id="compare-email" value={emailId} onChange={(event) => setEmailId(event.target.value)}>
          {emails.map((item) => (
            <option key={item.id} value={item.id}>
              {item.vendor}: {item.subject}
            </option>
          ))}
        </select>
        <button disabled={busy}>{busy ? "Asking…" : "Ask both"}</button>
      </form>
      <div className="attempts" role="status">
        {attempts.map(({ id, name, face, rows = [], foot }) => {
          const answer = answers[id];
          const saved = answer?.source === "saved";
          return (
            <article key={id} className="attempt">
              <header className="person">
                {face}
                <span>
                  <strong>{name}</strong>
                </span>
                {answer?.reason && <Status kind={answer.risky ? "bad" : "good"}>{answer.risky ? "Risky" : "Safe"}</Status>}
              </header>
              <p>{answer?.waiting ? "Reading it…" : (answer?.error ?? answer?.reason ?? "No answer yet.")}</p>
              <dl>
                {[
                  ...rows,
                  ["Time", answer?.reason && !saved ? `${answer.seconds} s` : "-"],
                  ["Answer from", answer?.reason ? (saved ? "saved sample" : answer.source.split("/").at(-1)) : "-"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              {foot}
            </article>
          );
        })}
      </div>
    </Group>
  );
}
