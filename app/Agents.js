"use client";

import { Fragment, useEffect, useState } from "react";
import { matchAgents, matchWords, rankMatches } from "./match.js";

const CLOSE = 20; // matches below this are mostly unrelated

// query = { text } when another part of the page asks for a search.
export default function Agents({ agents, roles, records, scoreOf, disabled, query, certify, onRecords }) {
  const [text, setText] = useState("");
  const [matches, setMatches] = useState(null); // [{ id, match }] after a search
  const [searching, setSearching] = useState(false);
  const [note, setNote] = useState("");
  const [testing, setTesting] = useState("");
  const [testNote, setTestNote] = useState(null); // { id, text }, shown under that agent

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
    }
  }

  function clear() {
    setText("");
    setMatches(null);
    setNote("");
  }

  useEffect(() => {
    if (query) search(query.text);
    // Only a new query should start a search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  async function runTest(agent) {
    setTesting(agent.id);
    const say = (text) => setTestNote({ id: agent.id, text });
    say(`Testing ${agent.name} on 12 emails. This can take up to a minute.`);
    try {
      const { records: newRecords, certificate } = await certify(agent.id);
      onRecords(newRecords);
      say(
        `${agent.name} got ${certificate.right} of ${certificate.total} right, a mark of ${certificate.mark}. ` +
          (certificate.passed ? "Certificate earned." : "A certificate needs 80.") +
          (certificate.source === "saved" ? " This used saved sample replies." : "")
      );
    } catch (problem) {
      say(problem.message);
    } finally {
      setTesting("");
    }
  }

  const certificateOf = (id) => records.findLast((record) => record.type === "certificate" && record.agentId === id);
  const matchOf = (id) => matches?.find((item) => item.id === id)?.match;
  const shown = matches ? rankMatches(matches, scoreOf).map(({ id }) => agents.find((agent) => agent.id === id)) : agents;
  const busy = disabled || testing !== "";

  return (
    <section id="agents">
      <h2>Agents</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          search(text);
        }}
      >
        <label>
          What do you need help with?
          <input
            type="search"
            value={text}
            maxLength={200}
            placeholder="Is this invoice a scam?"
            onChange={(event) => setText(event.target.value)}
          />
        </label>
        <button type="submit" disabled={searching}>
          Search
        </button>{" "}
        {matches && (
          <button type="button" onClick={clear}>
            Clear
          </button>
        )}
      </form>
      <p role="status">{note}</p>

      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Agent</th>
              <th>Role</th>
              <th>Owner</th>
              <th>Model</th>
              <th>Allowed tools</th>
              <th>Certificate</th>
              {matches && <th className="number">Match</th>}
              <th className="number">Claimed</th>
              <th className="number">Proven</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((agent) => {
              const certificate = certificateOf(agent.id);
              return (
                <Fragment key={agent.id}>
                  <tr>
                    <td>
                      <strong>{agent.name}</strong>
                      <br />
                      {agent.headline}
                    </td>
                    <td>{roles[agent.role].label}</td>
                    <td>{agent.owner}</td>
                    <td className="model">{agent.model}</td>
                    <td>{roles[agent.role].tools.join(", ") || "None"}</td>
                    <td>
                      {certificate
                        ? `${certificate.passed ? "Passed" : "Not passed"}, ${certificate.mark}${certificate.source === "saved" ? " (sample)" : ""}`
                        : "Not tested"}
                      <br />
                      <button onClick={() => runTest(agent)} disabled={busy}>
                        {testing === agent.id ? "Testing…" : "Test"}
                      </button>
                    </td>
                    {matches && <td className="number">{matchOf(agent.id)}</td>}
                    <td className="number">{agent.claimed}</td>
                    <td className="number">
                      <strong>{scoreOf(agent.id)}</strong>
                    </td>
                  </tr>
                  {testNote?.id === agent.id && (
                    <tr>
                      <td colSpan={9} role="status">
                        {testNote.text}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
