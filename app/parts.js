"use client";

// Small pieces every screen shares. DESIGN.md says when to use which.
import { useEffect, useRef } from "react";
import { paint, paintWords } from "./ascii.js";

// ---------- ASCII characters ----------

// All characters on the page share one drawing loop and one cursor position.
const onPage = new Map(); // canvas -> how to draw it
let cursor = null;

function drawAll(time, calm) {
  for (const [canvas, item] of onPage) {
    const box = canvas.getBoundingClientRect();
    const hidden = box.width === 0 || box.bottom < 0 || box.top > innerHeight;
    if (hidden || (calm && item.drawnAt === box.width)) continue;
    item.drawnAt = box.width;
    const mouse = cursor && !calm ? [cursor.x - box.left, cursor.y - box.top] : null;
    if (item.words) {
      paintWords(canvas, item.words, { size: Math.round(box.width), height: Math.round(box.height), time, mouse });
      continue;
    }
    const { look, ...options } = item;
    const small = box.width < 150; // small ones use dots, because letters would blur
    paint(canvas, look, {
      cell: small ? Math.max(1.9, box.width / 24) : box.width / 58,
      dots: small,
      zoom: box.width < 50 ? 1.06 : 0.92,
      ...options,
      size: Math.round(box.width),
      height: Math.round(box.height),
      time,
      mouse,
    });
  }
}

let loop = 0;
function startLoop() {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const follow = (event) => (cursor = { x: event.clientX, y: event.clientY });
  addEventListener("pointermove", follow);
  let last = 0;
  const frame = (now) => {
    if (now - last > 60) {
      last = now;
      drawAll(calm.matches ? 1 : now / 1000, calm.matches);
    }
    loop = requestAnimationFrame(frame);
  };
  loop = requestAnimationFrame(frame);
}

// look = which character, or words to draw instead. The rest is explained in ascii.js.
export function Ascii({ look, words, label, className = "", cell, zoom, field, at }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const options = Object.entries({ words, cell, zoom, field, at }).filter(([, value]) => value !== undefined);
    onPage.set(canvas, { look, ...Object.fromEntries(options) });
    if (!loop) startLoop();
    return () => onPage.delete(canvas);
  }, [look, words, cell, zoom, field, at]);
  return <canvas ref={ref} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={!label} />;
}

export const Face = ({ agent, size = 48 }) => <Ascii look={agent.look} className={`face face-${size}`} />;

// ---------- Groups and rows ----------

// One small quiet name over one card. value sits on the right of the name.
export function Group({ title, value, children }) {
  return (
    <section className="group">
      <div className="group-name">
        <h2>{title}</h2>
        {value !== undefined && <div>{value}</div>}
      </div>
      <div className="card">{children}</div>
    </section>
  );
}

// Label on the left, value or control on the right.
export const Setting = ({ label, children }) => (
  <div className="row">
    <span>{label}</span>
    <span className="row-value">{children}</span>
  </div>
);

// A few choices side by side. options = [[value, label, count?]]
export function Choices({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="choices">
      {options.map(([key, text, count]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>
          {text}
          {count !== undefined && <span className="count">{count}</span>}
        </button>
      ))}
    </div>
  );
}

// ---------- Tags ----------

// Every skill has its own sign.
export const PROVIDERS = { meta: "Meta", groq: "Groq", nvidia: "NVIDIA" };
// What each tool opens, in plain words.
export const RECORDS = {
  vendor_domain: { name: "Sender records", sign: "@" },
  vendor_bank: { name: "Bank details", sign: "$" },
};
const SIGNS = {
  "sender checks": "@",
  "link checks": "//",
  "payment request checks": "$",
  "document review": "[]",
  "risk reports": "#",
  summaries: "~",
  "team lead": "^",
};
export const capital = (text) => text[0].toUpperCase() + text.slice(1);
export const Sign = ({ skill }) => (
  <span aria-hidden="true" className="sign">
    {SIGNS[skill] ?? "*"}
  </span>
);
export const Skill = ({ skill }) => (
  <span className="skill">
    <Sign skill={skill} />
    <span>{capital(skill)}</span>
  </span>
);

// kind: good (proven), bad (failed or risky), warn (in progress), none (not checked)
export const Status = ({ kind, children }) => <span className={`status ${kind}`}>{children}</span>;

export function Certificate({ certificate }) {
  if (!certificate) return <Status kind="none">Not tested</Status>;
  return certificate.passed ? <Status kind="good">Certified</Status> : <Status kind="bad">Failed test</Status>;
}

// ---------- Scores ----------

// Bright is proven, grey is what the agent claims.
export const ScoreBar = ({ proven, claimed }) => (
  <svg className="score-bar" viewBox="0 0 100 4" preserveAspectRatio="none" role="img" aria-label={`Proven ${proven}, claims ${claimed}`}>
    <path d="M0 2H100" className="track" />
    <path d={`M0 2H${claimed}`} className="claimed" />
    <path d={`M0 2H${proven}`} className="proven" />
  </svg>
);

export const Score = ({ value }) => <span className={value < 40 ? "score low" : "score"}>{value}</span>;

// How one job went, always shown out of 100.
export const Mark = ({ value }) =>
  value === null ? (
    <small>Not marked</small>
  ) : (
    <span className="mark">
      <Score value={value} />
      <small>/100</small>
    </span>
  );

export const ScoreCell = ({ proven, claimed }) => (
  <span className="score-cell">
    <span className="spread">
      <Score value={proven} />
      <small>claims {claimed}</small>
    </span>
    <ScoreBar proven={proven} claimed={claimed} />
  </span>
);

// Where a score went, and by how much.
export const Change = ({ before, after }) => (
  <span className="change">
    <Score value={after} />
    <small>{after === before ? "no change" : `${after > before ? "+" : ""}${after - before}`}</small>
  </span>
);

// ---------- Logs ----------

// lines = [{ who, what, why }]. Bad agents are shown in red.
export const Terminal = ({ lines, bad = [] }) => (
  <ol className="terminal">
    {lines.map((line, i) => (
      <li key={i}>
        <b className={bad.includes(line.who) ? "low" : undefined}>{line.who.toLowerCase().replaceAll(" ", "-")}$</b> {line.what}
        <span>{line.why}</span>
      </li>
    ))}
  </ol>
);

// ---------- Text ----------

export const firstName = (agent) => agent.name.split(" ")[0];
export const listNames = (names) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
export const shortDate = (date) =>
  new Date(`${date}T00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
