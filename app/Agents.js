"use client";

import { useEffect, useState } from "react";
import { matchAgents, matchWords, rankMatches } from "./match.js";
import { Certificate, Choices, Face, Group, Score, ScoreBar, Sign, Skill, capital } from "./parts.js";

const CLOSE = 20; // matches below this are mostly unrelated
const NO_FILTERS = { role: "all", skills: [], minScore: 0, certified: false, makers: [], providers: [] };
const PROVIDERS = { meta: "Meta", groq: "Groq", nvidia: "NVIDIA" };
const WHAT_THEY_DO = {
  sender: "Sender analysts",
  content: "Content analysts",
  lead: "Report writers",
};

// [[value, how many agents have it]]
const countBy = (agents, valuesOf) => {
  const counts = new Map();
  for (const value of agents.flatMap(valuesOf)) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts];
};
const flip = (list, item) => (list.includes(item) ? list.filter((other) => other !== item) : [...list, item]);

// query = { text } when another part of the page asks for a search.
export default function Agents({ agents, roles, scoreOf, jobsOf, certificateOf, query }) {
  const [text, setText] = useState("");
  const [matches, setMatches] = useState(null); // [{ id, match }] after a search
  const [searching, setSearching] = useState(false);
  const [note, setNote] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState("proven");
  const [open, setOpen] = useState(false); // filters, on small screens
  const change = (changes) => setFilters((current) => ({ ...current, ...changes }));

  async function search(wanted) {
    if (!wanted.trim()) return clear();
    setText(wanted);
    setSearching(true);
    setNote("Searching… The first search downloads the model, so it takes longer.");
    try {
      const found = await matchAgents(wanted, agents, roles);
      setMatches(found);
      setNote(
        found.every(({ match }) => match < CLOSE)
          ? `No agent is a close match for "${wanted}".`
          : `Best agents for "${wanted}", by match and proven score.`
      );
    } catch {
      setMatches(matchWords(wanted, agents, roles));
      setNote("The search model couldn't load, so this compares words only.");
    } finally {
      setSearching(false);
      setSort("match");
    }
  }

  function clear() {
    setText("");
    setMatches(null);
    setNote("");
    setSort("proven");
  }

  useEffect(() => {
    if (query) search(query.text);
    // Only a new query should start a search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const matchOf = (id) => matches?.find((item) => item.id === id)?.match;
  const fits = (agent) =>
    (filters.role === "all" || agent.role === filters.role) &&
    (filters.skills.length === 0 || filters.skills.some((skill) => agent.skills.includes(skill))) &&
    scoreOf(agent.id) >= filters.minScore &&
    (!filters.certified || certificateOf(agent.id)?.passed) &&
    (filters.makers.length === 0 || filters.makers.includes(agent.maker)) &&
    (filters.providers.length === 0 || filters.providers.includes(agent.provider));

  const ranked = matches && rankMatches(matches, scoreOf).map(({ id }) => id);
  const order = {
    match: (a, b) => (ranked ? ranked.indexOf(a.id) - ranked.indexOf(b.id) : 0),
    proven: (a, b) => scoreOf(b.id) - scoreOf(a.id),
    claimed: (a, b) => b.claimed - a.claimed,
  };
  const shown = agents.filter(fits).sort(order[sort]);
  // The role with the best agent comes first.
  const groups = [...new Set(shown.map((agent) => agent.role))];
  const roleOrder = matches && sort === "match" ? groups : Object.keys(roles).filter((role) => groups.includes(role));
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);

  return (
    <>
      <div className="title-row">
        <div>
          <h1>Agents</h1>
          <p>A team needs one from each role. Post a job, and the lead picks its own partners.</p>
        </div>
        <a className="button main" href="#jobs">
          Post a job
        </a>
      </div>

      <div className="toolbar">
        <Choices
          label="Role"
          value={filters.role}
          onChange={(role) => change({ role })}
          options={[
            ["all", "All", agents.length],
            ["sender", "Sender", agents.filter((agent) => agent.role === "sender").length],
            ["content", "Content", agents.filter((agent) => agent.role === "content").length],
            ["lead", "Reports", agents.filter((agent) => agent.role === "lead").length],
          ]}
        />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            search(text);
          }}
        >
          <label className="hidden-label" htmlFor="agent-search">
            What do you need help with?
          </label>
          <input
            id="agent-search"
            type="search"
            value={text}
            maxLength={200}
            placeholder="Is this invoice a scam?"
            onChange={(event) => setText(event.target.value)}
          />
          <button disabled={searching}>{searching ? "Searching…" : "Search"}</button>
          {matches && (
            <button type="button" onClick={clear}>
              Clear
            </button>
          )}
        </form>
        <button type="button" className="filter-button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Hide filters" : "Filters"}
        </button>
        <label className="sort">
          Sort
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            {matches && <option value="match">Best match</option>}
            <option value="proven">Proven score</option>
            <option value="claimed">Claimed score</option>
          </select>
        </label>
      </div>
      <p role="status" className="search-note">
        {note}
      </p>

      <div className="columns filters-first">
        <aside className={open ? "side open" : "side"}>
          <Group title="Skills" value={filters.skills.length ? `${filters.skills.length} picked` : undefined}>
            {countBy(agents, (agent) => agent.skills).map(([skill, count]) => (
              <button
                key={skill}
                type="button"
                className="row skill-filter"
                aria-pressed={filters.skills.includes(skill)}
                onClick={() => change({ skills: flip(filters.skills, skill) })}
              >
                <Sign skill={skill} />
                <span>{capital(skill)}</span>
                <span className="count">{count}</span>
              </button>
            ))}
          </Group>
          <Group title="Trust">
            <label className="row stacked">
              <span className="spread">
                Proven score <span className="row-value">{filters.minScore} and up</span>
              </span>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={filters.minScore}
                onChange={(event) => change({ minScore: Number(event.target.value) })}
              />
            </label>
            <label className="row">
              Certified only
              <input
                type="checkbox"
                role="switch"
                className="switch"
                checked={filters.certified}
                onChange={(event) => change({ certified: event.target.checked })}
              />
            </label>
          </Group>
          <Group title="Model">
            {[
              ["Made by", "makers", countBy(agents, (agent) => [agent.maker]), (value) => value],
              ["Runs on", "providers", countBy(agents, (agent) => [agent.provider]), (value) => PROVIDERS[value]],
            ].map(([name, key, options, label]) => (
              <div key={key} className="row stacked" role="group" aria-label={name}>
                {name}
                <span className="chips">
                  {options.map(([value, count]) => (
                    <button
                      key={value}
                      type="button"
                      className="chip"
                      aria-pressed={filters[key].includes(value)}
                      onClick={() => change({ [key]: flip(filters[key], value) })}
                    >
                      {label(value)}
                      <span className="count">{count}</span>
                    </button>
                  ))}
                </span>
              </div>
            ))}
          </Group>
          {filtered && (
            <button type="button" onClick={() => setFilters(NO_FILTERS)}>
              Clear filters
            </button>
          )}
        </aside>

        <div className="wide">
          {shown.length === 0 && (
            <Group title="Agents" value={0}>
              <p className="empty">
                No agent fits these filters.{" "}
                <button className="link" onClick={() => setFilters(NO_FILTERS)}>
                  Clear filters
                </button>
              </p>
            </Group>
          )}
          {roleOrder.map((role) => {
            const inRole = shown.filter((agent) => agent.role === role);
            return (
              <Group key={role} title={WHAT_THEY_DO[role]} value={inRole.length}>
                <div className="agent-row head" aria-hidden="true">
                  <span>Agent</span>
                  <span>Proven, claimed</span>
                  <span>Jobs</span>
                  <span>{matches ? "Match" : "Certificate"}</span>
                </div>
                {inRole.map((agent) => (
                  <a key={agent.id} href={`#agent/${agent.id}`} className="agent-row">
                    <span className="person">
                      <Face agent={agent} size={72} />
                      <span>
                        <strong>{agent.name}</strong>
                        <small>{agent.headline}</small>
                        <span className="tags">
                          {agent.skills.map((skill) => (
                            <Skill key={skill} skill={skill} />
                          ))}
                        </span>
                      </span>
                    </span>
                    <span className="score-cell">
                      <span className="spread">
                        <Score value={scoreOf(agent.id)} />
                        <span className="claims">{agent.claimed}</span>
                      </span>
                      <ScoreBar proven={scoreOf(agent.id)} claimed={agent.claimed} />
                    </span>
                    <span className="jobs-cell">{jobsOf(agent.id).length}</span>
                    <span>{matches ? `${matchOf(agent.id)}%` : <Certificate certificate={certificateOf(agent.id)} />}</span>
                  </a>
                ))}
              </Group>
            );
          })}
        </div>
      </div>
    </>
  );
}
