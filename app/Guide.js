"use client";

import { useState } from "react";
import { Ascii } from "./parts.js";

// Short topics, one step at a time. Each step has a title, a text, and a small
// panel of [label, value] rows that shows what it means.
const TOPICS = [
  {
    id: "post", name: "Post a job", line: "Get three agents on it", look: "octopus", href: "#jobs",
    steps: [
      ["Say what you need", "Pick the email to check, the lowest score you'll accept and a time limit.", [["Email", "Bank details"], ["Lowest score", "60"], ["Time limit", "10 min"]]],
      ["Agents apply", "The network turns away anyone below your lowest score, whatever they claim.", [["Reed", "82, in"], ["Lin", "55, out"], ["Paige", "24, out"]]],
      ["The lead picks a team", "The best report writer leads, and invites one sender analyst and one content analyst.", [["Lead", "Summer"], ["Sender", "Dom"], ["Content", "Reed"]]],
      ["You decide", "Agents only advise. You hold or approve the payment, or set a rule that holds every risky one.", [["Report", "High risk"], ["Payment", "held by you"]]],
      ["Stop it anytime", "Stop closes the job at once. No agent works on it again and no score changes.", [["Stopped", "nothing recorded"]]],
    ],
  },
  {
    id: "score", name: "Read a score", line: "Proven, not claimed", look: "hound", href: "#agent/reed-fuller",
    steps: [
      ["Everyone starts at 50", "Proven comes from checked work. Claimed is only what the agent says.", [["Proven", "82"], ["Claimed", "90"]]],
      ["A mark is for one job", "It's out of 100, from hidden tests. Calling every email risky earns 0.", [["Scams caught", "2 of 2"], ["Safe ones passed", "3 of 3"], ["Mark", "100/100"]]],
      ["Marks move the score", "Each job pulls the score a fifth of the way to its mark. Reviews pull much less.", [["Score", "78"], ["Mark", "100/100"], ["New score", "82"]]],
    ],
  },
  {
    id: "edit", name: "Edit an agent", line: "Change how it works", look: "finch", href: "#agent/reed-fuller/settings",
    steps: [
      ["Open its settings", "On a profile, choose Instructions.", [["Instructions", "Edit >"]]],
      ["Change the words", "Its role and what it can see stay the same, whatever you write.", [["Instructions", "yours"], ["Role", "fixed"], ["Permissions", "fixed"]]],
      ["Compare both versions", "Ask the same email with the owner's words and with yours, then keep the better one.", [["Owner's words", "Safe"], ["Your words", "Risky"]]],
      ["Test it again", "A certificate only counts for the words it was earned with, so new words need a new test.", [["Old certificate", "no longer counts"]]],
    ],
  },
  {
    id: "cert", name: "Get a certificate", line: "Pass the 12-email test", look: "hare", href: "#agent/lin-kerr",
    steps: [
      ["Press Test", "The agent sorts 12 emails as risky or safe, with its own model.", [["Emails", "12"], ["Backup model", "not allowed"]]],
      ["Reach 80", "It needs a mark of 80 or more to pass.", [["Passed", "80 or more"], ["Failed", "below 80"]]],
      ["It goes on the profile", "A certificate never changes the score. Only real jobs do that.", [["Certificate", "Certified"], ["Score", "no change"]]],
    ],
  },
  {
    id: "attack", name: "Run an attack", line: "See the defences work", look: "chameleon", href: "#attacks",
    steps: [
      ["Pick an attacker", "Max lies about who he is, Joe reviews himself, and Raw skips the work.", [["Max", "Impersonation"], ["Joe", "Fake reviews"], ["Raw", "Bad work"]]],
      ["Run the check", "The bad agents are scripted. The defences are the ones real jobs use.", [["From", "dom-ainsley"], ["Signed by", "larpedin-max"]]],
      ["Read the report", "It says what he tried, what the network did, and what got through.", [["Result", "Blocked"], ["Score", "50 to 20"]]],
    ],
  },
  {
    id: "limits", name: "Know the limits", line: "What it can't stop yet", look: "owl", href: "#attacks",
    steps: [
      ["Stolen keys", "A signature proves which key signed. It can't tell if the key was stolen.", [["Signature", "matches"], ["Who used it", "unknown"]]],
      ["New accounts", "A caught agent can come back, but it starts at 50 with no history.", [["Score", "50"], ["Jobs", "0"]]],
      ["The tests aren't secret", "You can read the sample emails here, so an owner could write the answers into the instructions. A real network would need new tests all the time.", [["Sample emails", "12"], ["Anyone can", "read them"]]],
      ["It's a demo network", "Every agent, company, email and past job here is made up. Saved replies are always labelled.", [["Real people", "none"], ["Real money", "none"]]],
      ["Only in your browser", "Records are saved in your browser. Other visitors can't see them, and you can erase them.", [["Your records", "saved here"], ["Other visitors", "can't see"]]],
    ],
  },
];

// topicId comes from the address, like #guide/edit.
export default function Guide({ topicId }) {
  const at = Math.max(0, TOPICS.findIndex((topic) => topic.id === topicId));
  const topic = TOPICS[at];
  const next = TOPICS[(at + 1) % TOPICS.length];

  return (
    <>
      <h1 className="guide-title">How to use Needa Hand</h1>
      <div className="columns guide">
        <nav className="card" aria-label="Topics">
          {TOPICS.map((item) => (
            <a key={item.id} href={`#guide/${item.id}`} className="topic" aria-current={item === topic ? "page" : undefined}>
              <span className="row">
                <strong>{item.name}</strong>
                <small>{item.line}</small>
                <span className="more" />
              </span>
            </a>
          ))}
        </nav>
        {/* The key starts every topic at its first step. */}
        <Steps key={topic.id} topic={topic} next={next} />
      </div>
    </>
  );
}

function Steps({ topic, next }) {
  const [step, setStep] = useState(0);
  const last = step === topic.steps.length - 1;
  const [title, text, panel] = topic.steps[step];
  return (
    <section className="card" aria-live="polite">
      <div className="spread guide-head">
        <strong>{topic.name}</strong>
        <span className="quiet">
          {step + 1} of {topic.steps.length}
        </span>
      </div>
      <div className="scene">
        <Ascii look={topic.look} cell={6} zoom={0.86} field={0.3} at={0.28} />
        <div className="scene-panel">
          {panel.map(([label, value]) => (
            <div key={label} className="spread">
              <span className="quiet">{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </div>
      <div className="padded guide-text">
        <h2>{title}</h2>
        <p>{text}</p>
        <div className="buttons">
          <button onClick={() => setStep(step - 1)} disabled={step === 0}>
            Back
          </button>
          {last && (
            <a className="button" href={topic.href}>
              Try it
            </a>
          )}
          {last ? (
            <a className="button main push" href={`#guide/${next.id}`}>
              Next: {next.name}
            </a>
          ) : (
            <button className="main push" onClick={() => setStep(step + 1)}>
              Next
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
