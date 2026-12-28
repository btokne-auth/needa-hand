"use client";

import { useState } from "react";
import { PALETTES } from "./ascii.js";
import Compare from "./Compare.js";
import {
  Ascii, Certificate, Change, Choices, Face, Group, Mark, PROVIDERS, RECORDS, Score, ScoreCell, Setting, Skill, Status,
  capital, firstName, listNames, shortDate,
} from "./parts.js";

const average = (numbers) => Math.round(numbers.reduce((sum, number) => sum + number, 0) / numbers.length);

export default function Profile({ agent, agents, attackers, roles, emails, records, history, scoreOf, jobsOf, certificateOf, testing, testNote, edited, disabled, onTest, onTry }) {
  const [sort, setSort] = useState("proven");
  const find = (id) => [...agents, ...attackers].find((item) => item.id === id);
  const real = agents.includes(agent); // the bad agents are scripted, so they have no model to test

  const points = history(agent.id);
  const jobs = jobsOf(agent.id).toReversed();
  const markIn = (job) => job.marks[job.team.indexOf(agent.id)];
  const partnersIn = (job) => job.team.filter((id) => id !== agent.id).map(find);
  const marks = jobs.map(markIn).filter((mark) => mark !== null);
  const best = jobs.find((job) => markIn(job) === Math.max(...marks));
  const reviews = records.filter((record) => record.type === "review" && record.to === agent.id).toReversed();
  const bestReview = reviews.toReversed().sort((a, b) => b.stars - a.stars)[0]; // the oldest of the best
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
        <dl className="facts">
          <Fact label="Proven score" note={`claims ${agent.claimed}`}>
            <Score value={scoreOf(agent.id)} />
          </Fact>
          <Fact label="Finished jobs" note={marks.length ? `${marks.filter((mark) => mark === 100).length} with a perfect mark` : "none yet"}>
            <span className="score">{jobs.length}</span>
          </Fact>
          <Fact label="Average mark" note="on hidden tests">
            {marks.length ? <Mark value={average(marks)} /> : <span className="score">-</span>}
          </Fact>
          <Fact label="Reviews" note={reviews.length ? `from ${reviews.length} ${reviews.length === 1 ? "job" : "jobs"}` : "none yet"}>
            <Stars value={reviews.length ? reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length : null} />
          </Fact>
        </dl>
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
          {best && (
            <Group title="Featured">
              <div className="featured">
                <div>
                  <small>Best job</small>
                  <Mark value={markIn(best)} />
                  <h3>{best.title}</h3>
                  <p>With {listNames(partnersIn(best).map(firstName))}</p>
                </div>
                {bestReview && (
                  <div>
                    <small>Best review</small>
                    <Stars value={bestReview.stars} />
                    <h3>“{bestReview.text}”</h3>
                    <p>From {find(bestReview.from).name}</p>
                  </div>
                )}
              </div>
            </Group>
          )}

          <div id="experience">
            <Group title="Experience" value={`${jobs.length} ${jobs.length === 1 ? "job" : "jobs"}`}>
              {jobs.length === 0 && <p className="empty">No finished jobs yet.</p>}
              {jobs.length > 0 && (
                <div className="job-row head" aria-hidden="true">
                  <span>Job</span>
                  <span>Worked with</span>
                  <span>Mark</span>
                  <span>Score after</span>
                </div>
              )}
              {jobs.map((job) => {
                const point = points.find((item) => item.jobId === job.id);
                return (
                  <div key={job.id} className="job-row">
                    <span>
                      <strong>{job.title}</strong>
                      <small>{shortDate(job.date)}</small>
                    </span>
                    <span className="job-team">
                      <span className="faces">
                        {partnersIn(job).map((partner) => (
                          <Face key={partner.id} agent={partner} size={36} />
                        ))}
                      </span>
                      <small>{listNames(partnersIn(job).map(firstName))}</small>
                    </span>
                    <Mark value={markIn(job)} />
                    {point ? <Change before={point.before} after={point.score} /> : <small>no change</small>}
                  </div>
                );
              })}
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
                  <ScoreCell proven={scoreOf(item.id)} claimed={item.claimed} />
                  {agents.includes(item) ? <Certificate certificate={certificateOf(item.id)} /> : <small>Scripted</small>}
                </a>
              ))}
            </Group>
          </div>

          {real && (
            <Compare
              title="Same email, both agents"
              emails={emails}
              attempts={sameRole.filter((item) => agents.includes(item)).map((item) => ({
                id: item.id,
                name: item.name,
                face: <Face agent={item} size={36} />,
                ask: (emailId) => onTry(item.id, emailId),
                rows: [["Proven score", <Score key="score" value={scoreOf(item.id)} />]],
              }))}
            />
          )}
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
                <Graph points={points} claimed={agent.claimed} color={PALETTES[agent.look][1]} />
              </div>
              {real && (
                <Setting label="Certificate">
                  {certificate && <Mark value={certificate.mark} />}
                  <Certificate certificate={certificate} />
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

          {real && <Try agent={agent} emails={emails} tools={tools} onTry={(emailId) => onTry(agent.id, emailId)} />}

          <div id="settings">
            <Group title="Settings">
              {real && (
                <a className="row" href={`#agent/${agent.id}/settings`}>
                  Instructions
                  <span className="row-value more">{edited ? "Yours" : "Edit"}</span>
                </a>
              )}
              <Setting label="Model">{real ? <code>{agent.model.split("/").at(-1)}</code> : "None, it's scripted"}</Setting>
              {real && <Setting label="Runs on">{PROVIDERS[agent.provider]}</Setting>}
              <Setting label="Can see">
                {tools.length ? tools.map((tool) => RECORDS[tool].name).join(", ") : "Partners' findings"}
              </Setting>
              <Setting label="Can't see">
                {Object.keys(RECORDS)
                  .filter((tool) => !tools.includes(tool))
                  .map((tool) => RECORDS[tool].name)
                  .join(", ")}
              </Setting>
            </Group>
          </div>
        </aside>
      </div>
    </>
  );
}

const Fact = ({ label, note, children }) => (
  <div>
    <dt>{label}</dt>
    <dd>
      {children}
      <small>{note}</small>
    </dd>
  </div>
);

const Stars = ({ value }) =>
  value === null ? (
    <span className="score">-</span>
  ) : (
    <span className="mark">
      <span className="score">{Number(value.toFixed(1))}</span>
      <small>of 5</small>
    </span>
  );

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

// Ask one agent about one sample email. Nothing is recorded.
function Try({ agent, emails, tools, onTry }) {
  const [emailId, setEmailId] = useState(emails[0].id);
  const [asked, setAsked] = useState(null); // { email, answer?, error? }
  const email = asked?.email;
  const waiting = asked && !asked.answer && !asked.error;

  async function ask(event) {
    event.preventDefault();
    const chosen = emails.find((item) => item.id === emailId);
    setAsked({ email: chosen });
    try {
      setAsked({ email: chosen, answer: await onTry(chosen.id) });
    } catch (problem) {
      setAsked({ email: chosen, error: problem.message });
    }
  }

  return (
    <Group title={`Try ${firstName(agent)}`} value={asked?.answer?.source === "saved" ? "Sample reply" : undefined}>
      <div className={asked ? "padded" : ""} role="status">
        {asked && (
          <p className="bubble mine">
            <strong>{email.subject}</strong>
            <br />
            From {email.from}
          </p>
        )}
        {asked?.answer &&
          tools.map((tool) => (
            <p key={tool} className="tool-step">
              <span aria-hidden="true">[x]</span> Looked up {RECORDS[tool].name.toLowerCase()}
            </p>
          ))}
        {asked && (
          <div className="answer">
            <Face agent={agent} size={36} />
            <div className="bubble">
              {waiting && "Reading it…"}
              {asked.error}
              {asked.answer && (
                <>
                  <Status kind={asked.answer.risky ? "bad" : "good"}>{asked.answer.risky ? "Risky" : "Safe"}</Status>
                  <p>{asked.answer.reason}</p>
                  {asked.answer.nextStep && <p>{asked.answer.nextStep}</p>}
                </>
              )}
            </div>
          </div>
        )}
      </div>
      <form className={asked ? "ask" : "ask alone-ask"} onSubmit={ask}>
        <label className="hidden-label" htmlFor="try-email">
          Sample email
        </label>
        <select id="try-email" value={emailId} onChange={(event) => setEmailId(event.target.value)}>
          {emails.map((item) => (
            <option key={item.id} value={item.id}>
              {item.vendor}: {item.subject}
            </option>
          ))}
        </select>
        <button disabled={waiting}>Ask</button>
      </form>
    </Group>
  );
}
