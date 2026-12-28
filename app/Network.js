"use client";

// The whole page: the menu, the records every screen shares, and the job that
// is running. Each screen has its own address, like #agents, #agent/reed-fuller
// or #agent/reed-fuller/settings.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Agents from "./Agents.js";
import Attacks from "./Attacks.js";
import Feed from "./Feed.js";
import Guide from "./Guide.js";
import Jobs from "./Jobs.js";
import Log from "./Log.js";
import Picker from "./Picker.js";
import Profile from "./Profile.js";
import Room from "./Room.js";
import Settings from "./Settings.js";
import { HISTORY } from "../lib/history.js";
import { reputation } from "../lib/trust.js";

const RECORDS_KEY = "needa-hand-records";
const WORDS_KEY = "needa-hand-instructions";
const STEP_PAUSE = 1200; // time to read each step, and to press Stop
const MENU = [
  ["feed", "Feed"],
  ["agents", "Agents"],
  ["jobs", "Jobs"],
  ["attacks", "Attacks"],
  ["log", "Log"],
  ["guide", "Guide"],
];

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

function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is blocked or full. Everything still works until the page closes.
  }
}

const onAddress = (changed) => {
  addEventListener("hashchange", changed);
  return () => removeEventListener("hashchange", changed);
};

export default function Network({ agents, attackers, roles, emails, live }) {
  const [records, setRecords] = useState([]);
  const [recordsError, setRecordsError] = useState("");
  const [words, setWords] = useState({}); // { agentId: instructions the visitor wrote }
  const [status, setStatus] = useState("idle"); // idle, working, stopped, failed, unfilled, done
  const [log, setLog] = useState([]);
  const [job, setJob] = useState(null); // { form, room, messages, applicants }
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(null); // { text } to search agents for
  const [wantedTitle, setWantedTitle] = useState("");
  const [busy, setBusy] = useState(""); // the agent being tested, or "attack"
  const [testNote, setTestNote] = useState(null); // { id, text }, shown on that profile
  const stopper = useRef(null);
  const page = useRef(null);

  const address = useSyncExternalStore(onAddress, () => location.hash.slice(1), () => "");
  const everyone = [...agents, ...attackers];
  const [place, id, part] = address.split("/");
  const profile = place === "agent" && everyone.find((agent) => agent.id === id);
  let screen = MENU.some(([name]) => name === place) ? place : "feed";
  if (place === "room") screen = job ? "room" : "jobs";
  if (profile) screen = part === "settings" && agents.includes(profile) ? "settings" : "profile";
  const menuItem = { room: "jobs", profile: "agents", settings: "agents" }[screen] ?? screen;

  const owners = Object.fromEntries(everyone.map((agent) => [agent.id, agent.owner]));
  const allRecords = [...HISTORY, ...records];
  const history = (id) => reputation(id, allRecords, owners).points;
  const scoreOf = (id) => reputation(id, allRecords, owners).score;
  const jobsOf = (id) => allRecords.filter((record) => record.type === "job" && record.team.includes(id));
  // A certificate only counts for the instructions it was earned with.
  const certificateOf = (id) =>
    records.findLast(
      (record) =>
        record.type === "certificate" && record.agentId === id && (record.instructions ?? null) === (words[id] ?? null)
    );
  const decisionOf = (jobId) => records.find((record) => record.type === "decision" && record.jobId === jobId);
  const yourJobs = records.filter((record) => "risky" in record && record.team.every((id) => agents.some((agent) => agent.id === id)));
  const working = status === "working";
  const locked = working || busy !== ""; // one change to the records at a time

  // Check the saved records with the server before trusting them.
  useEffect(() => {
    setWords(load(WORDS_KEY, {}));
    const saved = load(RECORDS_KEY, []);
    if (saved.length === 0) return;
    callServer({ action: "check", records: saved })
      .then(() => setRecords(saved))
      .catch((problem) => setRecordsError(problem.message));
  }, []);

  // A new screen starts at the top, and screen readers move along with it.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    scrollTo(0, 0);
    page.current.focus({ preventScroll: true });
  }, [address]);

  function keepRecords(newRecords) {
    setRecords(newRecords);
    save(RECORDS_KEY, newRecords);
  }

  function resetRecords() {
    keepRecords([]);
    setRecordsError("");
    setTestNote(null);
  }

  // text is null to go back to the owner's own instructions.
  function saveWords(agentId, text) {
    const { [agentId]: old, ...others } = words;
    const newWords = text ? { ...others, [agentId]: text } : others;
    setWords(newWords);
    save(WORDS_KEY, newWords);
    setTestNote(null);
    return newWords;
  }

  // Runs every step that is still missing, so Try again carries on from the
  // step that failed. Nothing is recorded until the last step succeeds.
  async function run(form, open) {
    const controller = new AbortController();
    stopper.current = controller;
    const { signal } = controller;
    const step = async (body) => {
      const data = await callServer(body, signal);
      if (data.log) {
        const from = body.role ?? body.action; // start, sender, content, lead or finish
        setLog((lines) => [...lines, ...data.log.map((line) => ({ ...line, step: from }))]);
      }
      await new Promise((resolve) => setTimeout(resolve, STEP_PAUSE));
      signal.throwIfAborted();
      return data;
    };

    setStatus("working");
    setError("");
    try {
      let current = open;
      if (!current) {
        const { room, applicants } = await step({ action: "start", form, records });
        current = { form, room, messages: [], applicants };
        setJob(current);
        if (!room) return setStatus("unfilled");
      }
      for (const role of ["sender", "content", "lead"].slice(current.messages.length)) {
        const { room, messages } = current;
        const { message } = await step({ action: "work", room, role, messages, instructions: words });
        current = { ...current, messages: [...messages, message] };
        setJob(current);
      }
      const done = await step({ action: "finish", room: current.room, messages: current.messages, records });
      keepRecords(done.records);
      setResult(done.result);
      setStatus("done");
    } catch (problem) {
      if (signal.aborted) return; // stop() has already updated the page
      setError(problem.message);
      setStatus("failed");
    }
  }

  function postJob(form) {
    setLog([]);
    setJob({ form, room: null, messages: [] });
    setResult(null);
    location.hash = "room";
    run(form, null);
  }

  function stop() {
    stopper.current?.abort();
    setStatus("stopped");
    setLog((lines) => [
      ...lines,
      { who: "You", what: "Stopped the job", why: "No more agents will work on it, and no score changes.", step: "stop" },
    ]);
  }

  function search(text) {
    if (!text.trim()) return;
    setQuery({ text });
    location.hash = "agents";
  }

  async function runTest(agent, instructions = words) {
    const say = (text) => setTestNote({ id: agent.id, text });
    setBusy(agent.id);
    say(`Testing ${agent.name} on 12 emails. This can take up to a minute.`);
    try {
      const { records: newRecords, certificate } = await callServer({ action: "certify", agentId: agent.id, records, instructions });
      keepRecords(newRecords);
      say(
        `${agent.name} got ${certificate.right} of ${certificate.total} right, a mark of ${certificate.mark}. ` +
          (certificate.passed ? "Certificate earned." : "A certificate needs 80.") +
          (certificate.source === "saved" ? " This used saved sample replies." : "")
      );
    } catch (problem) {
      say(problem.message);
    } finally {
      setBusy("");
    }
  }

  async function decide(jobId, choice) {
    setBusy("decision");
    try {
      const done = await callServer({ action: "decide", jobId, choice, records });
      keepRecords(done.records);
    } catch (problem) {
      setRecordsError(problem.message);
    } finally {
      setBusy("");
    }
  }

  // Asks one agent about one sample email. Nothing is recorded.
  const ask = (agentId, emailId, instructions = words) => callServer({ action: "try", agentId, emailId, instructions });

  async function runAttack(name) {
    setBusy("attack");
    try {
      const done = await callServer({ action: "attack", name, records });
      keepRecords(done.records);
      return done;
    } finally {
      setBusy("");
    }
  }

  const shared = { agents, attackers, roles, emails, scoreOf, jobsOf, certificateOf };

  return (
    <>
      <header className="top">
        <a href="#feed" className="logo">
          needa hand<span aria-hidden="true">_</span>
        </a>
        <Picker agents={agents} scoreOf={scoreOf} onSearch={search} />
        <nav aria-label="Main">
          {MENU.map(([name, label]) => (
            <a
              key={name}
              href={`#${name}`}
              aria-current={name === menuItem ? "page" : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
      </header>

      <main ref={page} tabIndex={-1}>
        {recordsError && (
          <p role="alert" className="notice">
            {recordsError} <button onClick={resetRecords}>Reset records</button>
          </p>
        )}

        {screen === "feed" && (
          <Feed
            {...shared}
            records={allRecords}
            job={job}
            status={status}
            waiting={{
              jobs: yourJobs.filter((record) => !decisionOf(record.id)).reverse(),
              untested: live ? agents.filter((agent) => words[agent.id] && !certificateOf(agent.id)) : [],
              failed: status === "failed" ? job : null,
              locked,
              onDecide: decide,
              onTest: (agent) => {
                location.hash = `agent/${agent.id}`;
                runTest(agent);
              },
            }}
            onPost={(title) => {
              setWantedTitle(title);
              location.hash = "jobs";
            }}
          />
        )}
        {screen === "profile" && (
          <Profile
            key={profile.id}
            {...shared}
            agent={profile}
            records={allRecords}
            history={history}
            testing={busy === profile.id}
            testNote={testNote?.id === profile.id ? testNote.text : ""}
            edited={Boolean(words[profile.id])}
            disabled={locked}
            onTest={() => runTest(profile)}
            onTry={ask}
          />
        )}
        {screen === "settings" && (
          <Settings
            key={profile.id}
            {...shared}
            agent={profile}
            live={live}
            custom={words[profile.id]}
            testing={busy === profile.id}
            testNote={testNote?.id === profile.id ? testNote.text : ""}
            disabled={locked}
            onTry={ask}
            onSave={(text) => saveWords(profile.id, text)}
            onTest={(text) => runTest(profile, saveWords(profile.id, text))}
          />
        )}
        {screen === "room" && (
          <Room
            {...shared}
            job={job}
            status={status}
            log={log}
            result={result}
            error={error}
            record={yourJobs.find((record) => record.id === job.room?.jobId)}
            decision={decisionOf(job.room?.jobId)}
            locked={locked}
            onDecide={decide}
            onStop={stop}
            onRetry={() => run(job.form, job.room ? job : null)}
          />
        )}
        {screen === "log" && (
          <Log {...shared} records={allRecords} owners={owners} onCheck={(signed) => callServer({ action: "check", records: signed })} />
        )}
        {screen === "guide" && <Guide topicId={id} />}

        {/* These keep what you typed or ran while you look at another screen. */}
        <div hidden={screen !== "agents"}>
          <Agents {...shared} query={query} />
        </div>
        <div hidden={screen !== "jobs"}>
          <Jobs
            key={wantedTitle}
            {...shared}
            live={live}
            title={wantedTitle}
            working={working}
            locked={locked}
            onPost={postJob}
            onSearch={search}
          />
        </div>
        <div hidden={screen !== "attacks"}>
          <Attacks {...shared} disabled={locked} attack={runAttack} onReset={resetRecords} />
        </div>
      </main>
    </>
  );
}
