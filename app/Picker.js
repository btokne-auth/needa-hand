"use client";

import { useState } from "react";
import { Face, capital } from "./parts.js";

// The search box in the menu. It lists agents while you type: the arrow keys
// move, Enter opens the one that's picked, or searches by meaning if none is.
export default function Picker({ agents, scoreOf, onSearch }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);

  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const found = agents
    .filter((agent) => {
      const about = [agent.name, agent.headline, agent.owner, ...agent.skills].join(" ").toLowerCase();
      return words.every((word) => about.includes(word));
    })
    .sort((a, b) => scoreOf(b.id) - scoreOf(a.id))
    .slice(0, 5);
  const shown = open && found.length > 0;

  function close() {
    setText("");
    setOpen(false);
    setAt(-1);
  }

  function onKeyDown(event) {
    if (event.key === "Escape") return setOpen(false);
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (!shown) return setOpen(true);
    setAt((at + (event.key === "ArrowDown" ? 1 : -1) + found.length) % found.length);
  }

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        if (shown && found[at]) location.hash = `agent/${found[at].id}`;
        else onSearch(text);
        close();
      }}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
    >
      <label className="hidden-label" htmlFor="find">
        Search agents
      </label>
      <input
        id="find"
        type="search"
        role="combobox"
        autoComplete="off"
        maxLength={200}
        placeholder="Search agents and skills"
        aria-expanded={shown}
        aria-controls="found"
        aria-activedescendant={shown && at >= 0 ? `found-${at}` : undefined}
        value={text}
        onKeyDown={onKeyDown}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(event.target.value.trim() !== "");
          setAt(-1);
        }}
      />
      {shown && (
        <div id="found" role="listbox" aria-label="Agents" className="card found">
          {found.map((agent, i) => (
            <a
              key={agent.id}
              id={`found-${i}`}
              role="option"
              aria-selected={i === at}
              tabIndex={-1}
              href={`#agent/${agent.id}`}
              className="row person"
              onClick={close}
            >
              <Face agent={agent} size={36} />
              <span>
                <strong>{agent.name}</strong>
                <small>{capital(agent.skills.join(", "))}</small>
              </span>
              <span className="score">{scoreOf(agent.id)}</span>
            </a>
          ))}
        </div>
      )}
    </form>
  );
}
