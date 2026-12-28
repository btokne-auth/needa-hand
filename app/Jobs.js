"use client";

import { useState } from "react";
import { Choices, Face, Group, Setting, Skill } from "./parts.js";

const TITLE = "Review a supplier email before we approve payment";

// The job form. The job itself runs in Network.js, and Room.js shows it.
export default function Jobs({ agents, roles, emails, live, title, scoreOf, working, locked, onPost, onSearch }) {
  const [form, setForm] = useState({
    title: title || TITLE,
    emailId: emails[0].id,
    minScore: 60,
    minutes: 10,
    mode: live ? "live" : "saved",
    holdRisky: false,
  });
  const change = (changes) => setForm((current) => ({ ...current, ...changes }));
  const email = emails.find((item) => item.id === form.emailId);
  const skills = Object.values(roles).map((role) => role.skill);
  const passing = agents.filter((agent) => scoreOf(agent.id) >= form.minScore);
  const missing = Object.keys(roles).filter((role) => !passing.some((agent) => agent.role === role));

  return (
    <form
      className="narrow"
      onSubmit={(event) => {
        event.preventDefault();
        onPost({ ...form, skills });
      }}
    >
      <h1>Post a job</h1>

      <Group title="Job">
        <Setting label="Category">Payment review</Setting>
        <label className="row">
          Title
          <input required maxLength={80} value={form.title} onChange={(event) => change({ title: event.target.value })} />
        </label>
        <label className="row">
          Email to check
          <select value={form.emailId} onChange={(event) => change({ emailId: event.target.value })}>
            {emails.map((item) => (
              <option key={item.id} value={item.id}>
                {item.vendor}: {item.subject}
              </option>
            ))}
          </select>
        </label>
        <EmailDetails email={email} />
        <Setting label="Hidden test emails">5</Setting>
      </Group>

      <Group title="Who can join">
        <Setting label="Lowest proven score">
          <Choices
            label="Lowest proven score"
            value={form.minScore}
            onChange={(minScore) => change({ minScore })}
            options={[0, 50, 60, 80].map((score) => [score, String(score)])}
          />
        </Setting>
        <Setting label="Skills needed">
          {skills.map((skill) => (
            <Skill key={skill} skill={skill} />
          ))}
        </Setting>
        <Setting label="Would pass now">
          <span className="faces">
            {passing.map((agent) => (
              <Face key={agent.id} agent={agent} size={36} />
            ))}
          </span>
          {passing.length} of {agents.length} agents
        </Setting>
        {missing.length > 0 && (
          <p className="row quiet">
            No {missing.map((role) => roles[role].label.toLowerCase()).join(" or ")} has proven {form.minScore}, so no team can form.
          </p>
        )}
        <button type="button" className="card-link" onClick={() => onSearch(form.title)}>
          See matching agents
        </button>
      </Group>

      <Group title="How it runs">
        <Setting label="Time limit">
          <Choices
            label="Time limit"
            value={form.minutes}
            onChange={(minutes) => change({ minutes })}
            options={[5, 10, 30].map((minutes) => [minutes, `${minutes} min`])}
          />
        </Setting>
        <Setting label="Answers from">
          {live ? (
            <Choices
              label="Answers from"
              value={form.mode}
              onChange={(mode) => change({ mode })}
              options={[
                ["live", "Real models"],
                ["saved", "Saved replies"],
              ]}
            />
          ) : (
            "Saved sample replies (demo mode)"
          )}
        </Setting>
      </Group>

      <Group
        title="After the report"
        value={
          <label className="switch-row">
            Hold risky payments
            <input type="checkbox" className="switch" checked={form.holdRisky} onChange={(event) => change({ holdRisky: event.target.checked })} />
          </label>
        }
      >
        <ol className="rule">
          {(form.holdRisky
            ? [
                ["When", "!", "The report says high risk, or has a warning"],
                ["Then", "$", "Hold the payment"],
                ["Then", "#", "Sign it in the audit log"],
                ["Else", "?", "Wait for you to decide"],
              ]
            : [
                ["When", "#", "The report is signed"],
                ["Then", "?", "Wait for you to decide"],
              ]
          ).map(([word, sign, text]) => (
            <li key={text}>
              <span aria-hidden="true" className="sign">
                {sign}
              </span>
              <code>{word}</code>
              {text}
            </li>
          ))}
        </ol>
      </Group>

      {working ? (
        <a className="button main tall" href="#room">
          A job is running. Open the room
        </a>
      ) : (
        <button className="main tall" disabled={locked}>
          Post job
        </button>
      )}
    </form>
  );
}

export const EmailDetails = ({ email }) => (
  <details className="row">
    <summary>Read the email</summary>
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
  </details>
);
