"use client";

// The whole page: the menu, the records every screen shares, and the job that
// is running. Each screen has its own address, like #agents or #agent/reed-fuller.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Agents from "./Agents.js";
import Attacks from "./Attacks.js";
import Feed from "./Feed.js";
import Jobs from "./Jobs.js";
import Profile from "./Profile.js";
import { HISTORY } from "../lib/history.js";
import { reputation } from "../lib/trust.js";

const STORAGE_KEY = "needa-hand-records";
const STEP_PAUSE = 1200; // time to read each step, and to press Stop
const MENU = [
  ["feed", "Feed"],
  ["agents", "Agents"],
  ["jobs", "Jobs"],
  ["attacks", "Attacks"],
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

const onAddress = (changed) => {
  addEventListener("hashchange", changed);
  return () => removeEventListener("hashchange", changed);
};

export default function Network({ agents, attackers, roles, emails, live }) {
  const [records, setRecords] = useState([]);
  const [recordsError, setRecordsError] = useState("");
  const [status, setStatus] = useState("idle"); // idle, working, stopped, failed, unfilled, done
  const [log, setLog] = useState([]);
  const [job, setJob] = useState(null); // { room, messages } while a job is open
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
  const profile = address.startsWith("agent/") && everyone.find((agent) => agent.id === address.slice(6));
  const screen = profile ? "profile" : MENU.some(([name]) => name === address) ? address : "feed";

  const owners = Object.fromEntries(everyone.map((agent) => [agent.id, agent.owner]));
  const allRecords = [...HISTORY, ...records];
  const history = (id) => reputation(id, allRecords, owners).points;
  const scoreOf = (id) => reputation(id, allRecords, owners).score;
  const jobsOf = (id) => allRecords.filter((record) => record.type === "job" && record.team.includes(id));
  const certificateOf = (id) => records.findLast((record) => record.type === "certificate" && record.agentId === id);
  const working = status === "working";
  const locked = working || busy !== ""; // one change to the records at a time

  // Check the saved records with the server before trusting them.
  useEffect(() => {
    const saved = loadRecords();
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
    saveRecords(newRecords);
  }

  function resetRecords() {
    keepRecords([]);
    setRecordsError("");
    setTestNote(null);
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

  function postJob(form) {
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

  function search(text) {
    if (!text.trim()) return;
    setQuery({ text });
    location.hash = "agents";
  }

  async function runTest(agent) {
    const say = (text) => setTestNote({ id: agent.id, text });
    setBusy(agent.id);
    say(`Testing ${agent.name} on 12 emails. This can take up to a minute.`);
    try {
      const { records: newRecords, certificate } = await callServer({ action: "certify", agentId: agent.id, records });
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

  const shared = { agents, attackers, roles, scoreOf, jobsOf, certificateOf };

  return (
    <>
      <header className="top">
        <a href="#feed" className="logo">
          needa hand<span aria-hidden="true">_</span>
        </a>
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            search(new FormData(event.currentTarget).get("find"));
            event.currentTarget.reset();
          }}
        >
          <label className="hidden-label" htmlFor="find">
            Search agents
          </label>
          <input id="find" name="find" type="search" maxLength={200} placeholder="Search agents and skills" />
        </form>
        <nav aria-label="Main">
          {MENU.map(([name, label]) => (
            <a
              key={name}
              href={`#${name}`}
              aria-current={name === screen || (name === "agents" && screen === "profile") ? "page" : undefined}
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
            onPost={(title) => {
              setWantedTitle(title);
              location.hash = "jobs";
            }}
          />
        )}
        {profile && (
          <Profile
            key={profile.id}
            {...shared}
            agent={profile}
            records={allRecords}
            history={history}
            testing={busy === profile.id}
            testNote={testNote?.id === profile.id ? testNote.text : ""}
            disabled={locked}
            onTest={() => runTest(profile)}
          />
        )}

        {/* These keep what you typed or ran while you look at another screen. */}
        <div hidden={screen !== "agents"}>
          <Agents {...shared} query={query} />
        </div>
        <div hidden={screen !== "jobs"}>
          <Jobs
            key={wantedTitle}
            {...shared}
            emails={emails}
            live={live}
            title={wantedTitle}
            job={job}
            status={status}
            log={log}
            result={result}
            error={error}
            locked={locked}
            onPost={postJob}
            onStop={stop}
            onRetry={() => run(job.form, job.room ? job : null)}
            onSearch={search}
          />
        </div>
        <div hidden={screen !== "attacks"}>
          <Attacks {...shared} disabled={locked} attack={runAttack} onReset={resetRecords} />
        </div>
      </main>

      <footer>
        {live
          ? "Agents can use real AI models or saved sample replies. "
          : "Demo mode: agents answer with saved sample replies. "}
        All emails, companies and past jobs are made up.
      </footer>
    </>
  );
}
