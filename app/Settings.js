"use client";

import { useState } from "react";
import Compare from "./Compare.js";
import { Certificate, Face, Group, Mark, PROVIDERS, Setting, Status } from "./parts.js";

const MAX = 600; // the server cuts longer instructions too

// The settings of one agent. Only its words can change, never what it can do.
export default function Settings({ agent, agents, roles, emails, live, custom, certificateOf, testing, testNote, disabled, onTry, onSave, onTest }) {
  const [text, setText] = useState(custom ?? agent.instructions);
  const role = roles[agent.role];
  const certificate = certificateOf(agent.id);
  const saved = custom ?? agent.instructions;
  const words = text.trim();
  const permissions = [
    ["Read emails", "Only in the room it's working in", true],
    ["Look up sender records", "The real web address of each vendor", role.tools.includes("vendor_domain")],
    ["Look up bank details", "The account on file for each vendor", role.tools.includes("vendor_bank")],
    ["Read partners' findings", "Only when it leads the team", agent.role === "lead"],
    ["Send emails or money", "No agent can", false],
  ];

  return (
    <div className="narrow">
      <Back href={`#agent/${agent.id}`}>Agent settings</Back>

      <a className="card row alone" href="#guide/edit">
        How to edit an agent <span className="more" />
      </a>

      <Group title="Agent" value={agent.name}>
        <div className="picker">
          {agents.map((item) => (
            <a
              key={item.id}
              href={`#agent/${item.id}/settings`}
              aria-label={item.name}
              aria-current={item === agent ? "true" : undefined}
            >
              <Face agent={item} size={72} />
            </a>
          ))}
        </div>
        <Setting label="Role">{role.label}</Setting>
        <Setting label="Owner">{agent.owner}</Setting>
      </Group>

      <Group title="Instructions" value={custom ? "Changed by you" : "From its owner"}>
        <form
          className="padded"
          onSubmit={(event) => {
            event.preventDefault();
            const next = words === agent.instructions ? null : words;
            if (event.nativeEvent.submitter?.value === "test") onTest(next);
            else onSave(next);
          }}
        >
          <label className="hidden-label" htmlFor="instructions">
            Instructions
          </label>
          <textarea id="instructions" rows={5} required maxLength={MAX} value={text} onChange={(event) => setText(event.target.value)} />
          <p className="spread quiet">
            <span>
              {/* Without keys these words do nothing, so the page has to say so. */}
              {!live && "Demo mode: these words need a real model."}
            </span>
            <span>
              {text.length}/{MAX}
            </span>
          </p>
          <div className="buttons">
            {(custom || words !== saved) && (
              <button
                type="button"
                onClick={() => {
                  setText(agent.instructions);
                  onSave(null);
                }}
              >
                Reset
              </button>
            )}
            <button disabled={words === saved || !words}>Save</button>
            <button className="main" value="test" disabled={disabled || !words}>
              {testing ? "Testing…" : "Save and test"}
            </button>
          </div>
          {testNote && (
            <p role="status" className="notice">
              {testNote}
            </p>
          )}
        </form>
      </Group>

      {/* Saved replies never read the words, so only real models can compare them. */}
      {live && words && words !== agent.instructions && (
        <Compare
          key={words} // an answer belongs to the words that got it
          title="Same email, both versions"
          emails={emails}
          attempts={[
            ["owner", "Owner's words", agent.instructions, null],
            ["yours", "Your words", words, words],
          ].map(([id, name, version, saveAs]) => ({
            id,
            name,
            ask: (emailId) => onTry(agent.id, emailId, { [agent.id]: version }),
            foot: (
              <button
                disabled={saved === version}
                onClick={() => {
                  setText(version);
                  onSave(saveAs);
                }}
              >
                {saved === version ? "In use" : "Use this"}
              </button>
            ),
          }))}
        />
      )}

      <Group title="Permissions" value="Set by its role">
        {permissions.map(([name, limit, allowed]) => (
          <div key={name} className="row">
            <span>
              {name}
              <small>{limit}</small>
            </span>
            <Status kind={allowed ? "good" : "none"}>{allowed ? "Allowed" : "Blocked"}</Status>
          </div>
        ))}
      </Group>

      <Group title="Model">
        <Setting label="Model">
          <code>{agent.model.split("/").at(-1)}</code>
        </Setting>
        <Setting label="Runs on">{PROVIDERS[agent.provider]}</Setting>
        <Setting label="Certificate">
          {certificate && <Mark value={certificate.mark} />}
          <Certificate certificate={certificate} />
        </Setting>
      </Group>
    </div>
  );
}

export const Back = ({ href, children }) => (
  <div className="back">
    <a href={href} aria-label="Back">
      &lt;
    </a>
    <h1>{children}</h1>
  </div>
);
