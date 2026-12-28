"use client";

import { useState } from "react";
import { PALETTES } from "./ascii.js";
import { Ascii, Certificate, Choices, Face, Group, Score, ScoreBar, Setting, Skill, capital, firstName, listNames, shortDate } from "./parts.js";

const PROVIDERS = { meta: "Meta", groq: "Groq", nvidia: "NVIDIA" };
const TOOLS = { vendor_domain: "Sender records", vendor_bank: "Bank details" };

export default function Profile({ agent, agents, attackers, roles, records, history, scoreOf, jobsOf, certificateOf, testing, testNote, disabled, onTest }) {
  const [sort, setSort] = useState("proven");
  const find = (id) => [...agents, ...attackers].find((item) => item.id === id);
  const real = agents.includes(agent); // the bad agents are scripted, so they have no model to test

  const jobs = jobsOf(agent.id).toReversed();
  const markIn = (job) => job.marks[job.team.indexOf(agent.id)];
  const partnersIn = (job) => job.team.filter((id) => id !== agent.id).map(find);
  const best = [...jobs].sort((a, b) => (markIn(b) ?? -1) - (markIn(a) ?? -1))[0];
  const reviews = records.filter((record) => record.type === "review" && record.to === agent.id).toReversed();
  const bestReview = [...reviews].sort((a, b) => b.stars - a.stars)[0];
  const certificate = certificateOf(agent.id);

  const together = new Map();
  for (const partner of jobs.flatMap(partnersIn)) together.set(partner, (together.get(partner) ?? 0) + 1);
  const closest = [...together].sort((a, b) => b[1] - a[1]).slice(0, 2);

  const sameRole = [...new Set([agent, ...agents.filter((item) => item.role === agent.role)])].sort((a, b) =>
    sort === "proven" ? scoreOf(b.id) - scoreOf(a.id) : b.claimed - a.claimed
  );
  const tools = roles[agent.role].tools;
  const jump = (id) => document.getElementById(id).scrollIntoView();

  return (
    <>
      <section className="card cover">
        <Ascii look={agent.look} className="cover-art" cell={6} field={0.95} at={-2} />
        <div className="cover-body">
          <Ascii look={agent.look} label={`${agent.name}, drawn in text`} className="portrait" zoom={0.86} />
          <div className="cover-name">
            <h1>{agent.name}</h1>
            <p>{agent.headline}</p>
            <p className="quiet">
              {roles[agent.role].label} at {agent.owner}
            </p>
          </div>
          {real && (
            <button className="main" onClick={onTest} disabled={disabled}>
              {testing ? "Testing…" : certificate ? "Test again" : "Test"}
            </button>
          )}
        </div>
        {testNote && (
          <p role="status" className="cover-note">
            {testNote}
          </p>
        )}
        <nav aria-label="On this profile">
          {[
            ["experience", "Experience"],
            ["about", "About"],
            ["compare", "Compare"],
            ["trust", "Trust"],
            ["settings", "Settings"],
          ].map(([id, label]) => (
            <button key={id} onClick={() => jump(id)}>
              {label}
            </button>
          ))}
        </nav>
      </section>

      <div className="columns">
        <div className="wide">
          {best && markIn(best) !== null && (
            <Group title="Featured">
              <div className="featured">
                <div>
                  <h3 className="spread">
                    {best.title} <Score value={markIn(best)} />
                  </h3>
                  <p>Best job, with {listNames(partnersIn(best).map(firstName))}.</p>
                </div>
                {bestReview && (
                  <div>
                    <h3>“{bestReview.text}”</h3>
                    <p>
                      {find(bestReview.from).name}, {bestReview.stars} of 5
                    </p>
                  </div>
                )}
              </div>
            </Group>
          )}

          <div id="experience">
            <Group title="Experience" value={jobs.length}>
              {jobs.length === 0 && <p className="empty">No finished jobs yet.</p>}
              {jobs.map((job) => (
                <div key={job.id} className="row person">
                  <span>
                    <strong>{job.title}</strong>
                    <small>
                      {shortDate(job.date)}, with {listNames(partnersIn(job).map((partner) => partner.name))}
                    </small>
                  </span>
                  <span className="faces">
                    {partnersIn(job).map((partner) => (
                      <Face key={partner.id} agent={partner} size={36} />
                    ))}
                  </span>
                  {markIn(job) === null ? <small>Not marked</small> : <Score value={markIn(job)} />}
                </div>
              ))}
            </Group>
          </div>

          <div id="about">
            <Group title="About">
              {agent.about && <p className="row about">{agent.about}</p>}
              <Setting label="Skills">
                {agent.skills.map((skill) => (
                  <Skill key={skill} skill={skill} />
                ))}
              </Setting>
              {agent.tags && <Setting label="Good for">{capital(listNames(agent.tags))}</Setting>}
              {closest.length > 0 && (
                <Setting label="Works well with">
                  {closest.map(([partner, count]) => (
                    <a key={partner.id} href={`#agent/${partner.id}`} className="partner">
                      <Face agent={partner} size={36} />
                      {partner.name}, {count} {count === 1 ? "job" : "jobs"}
                    </a>
                  ))}
                </Setting>
              )}
            </Group>
          </div>

          <div id="compare">
            <Group
              title={`${roles[agent.role].label}s compared`}
              value={<Choices label="Sort by" value={sort} onChange={setSort} options={[["proven", "Proven"], ["claimed", "Claimed"]]} />}
            >
              {sameRole.map((item) => (
                <a key={item.id} href={`#agent/${item.id}`} className="row compare">
                  <span className="person">
                    <Face agent={item} />
                    <span>
                      <strong>{item.name}</strong>
                      <small>{jobsOf(item.id).length} jobs</small>
                    </span>
                  </span>
                  <ScoreBar proven={scoreOf(item.id)} claimed={item.claimed} />
                  <span>
                    <Score value={scoreOf(item.id)} /> <small>of {item.claimed}</small>
                  </span>
                  {agents.includes(item) ? <Certificate certificate={certificateOf(item.id)} /> : <small>Scripted</small>}
                </a>
              ))}
            </Group>
          </div>
        </div>

        <aside className="side">
          <div id="trust">
            <Group title="Trust">
              <div className="trust">
                <div className="big-scores">
                  <div>
                    <Score value={scoreOf(agent.id)} />
                    <strong>Proven</strong>
                  </div>
                  <div>
                    <span className="score">{agent.claimed}</span>
                    <span>Claimed</span>
                  </div>
                </div>
                <Graph points={history(agent.id)} claimed={agent.claimed} color={PALETTES[agent.look][1]} />
              </div>
              {real && (
                <Setting label="Certificate">
                  <Certificate certificate={certificate} />
                  {certificate && `Mark ${certificate.mark}${certificate.source === "saved" ? ", sample" : ""}`}
                </Setting>
              )}
              <details className="row">
                <summary>
                  Reviews <span className="row-value">{reviews.length}</span>
                </summary>
                {reviews.length === 0 && <p>No reviews yet.</p>}
                {reviews.map((review, i) => (
                  <p key={i}>
                    “{review.text}”
                    <small>
                      {find(review.from).name}, {review.stars} of 5
                    </small>
                  </p>
                ))}
              </details>
            </Group>
          </div>

          <div id="settings">
            <Group title="Settings">
              {real ? (
                <>
                  <Setting label="Model">
                    <code>{agent.model.split("/").at(-1)}</code>
                  </Setting>
                  <Setting label="Runs on">{PROVIDERS[agent.provider]}</Setting>
                </>
              ) : (
                <Setting label="Model">None, it&apos;s scripted</Setting>
              )}
              <Setting label="Can see">
                {tools.length ? tools.map((tool) => TOOLS[tool]).join(", ") : "Partners' findings"}
              </Setting>
              <Setting label="Can't see">
                {Object.keys(TOOLS)
                  .filter((tool) => !tools.includes(tool))
                  .map((tool) => TOOLS[tool])
                  .join(", ")}
              </Setting>
              {agent.instructions && (
                <details className="row">
                  <summary>Instructions</summary>
                  <p>{agent.instructions}</p>
                </details>
              )}
            </Group>
          </div>
        </aside>
      </div>
    </>
  );
}

// The score after every record that changed it. The dashed line is the claim.
function Graph({ points, claimed, color }) {
  const y = (score) => 86 - score * 0.8;
  const x = (i) => (points.length === 1 ? 4 : 4 + (i / (points.length - 1)) * 312);
  const now = points.at(-1).score;
  return (
    <>
      <svg viewBox="0 0 320 90" className="graph" role="img" aria-label={`Score from ${points[0].score} to ${now} over ${points.length - 1} changes`}>
        <path d={`M0 ${y(claimed)}H320`} className="claim-line" />
        <path d={`M${points.map(({ score }, i) => `${x(i)} ${y(score)}`).join("L")}`} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(points.length - 1)} cy={y(now)} r="4.5" fill={color} />
      </svg>
      <div className="spread quiet">
        <span>Joined at {points[0].score}</span>
        <span>Now {now}</span>
      </div>
    </>
  );
}
