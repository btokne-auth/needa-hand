// Who gets the job. The network filters applicants and picks the lead, then the
// lead finds its own partners. Every decision comes with a reason for the log.
import { ROLES } from "./agents.js";

// An agent applies when it has a skill the job asks for.
export function findApplicants(job, agents) {
  return agents.filter((agent) => agent.skills.some((skill) => job.skills.includes(skill)));
}

// Splits applicants by the job's minimum PROVEN score. Claims are ignored.
export function filterApplicants(job, applicants, scores) {
  return applicants.map((agent) => {
    const passed = scores[agent.id] >= job.minScore;
    const reason = `Proven score ${scores[agent.id]} is ${passed ? "at or above" : "below"} the minimum of ${job.minScore}. It claimed ${agent.claimed}.`;
    return { agent, passed, reason };
  });
}

// The best proven agent for a role, or null if nobody fits.
export function bestFor(role, candidates, scores) {
  const matches = candidates
    .filter((agent) => agent.role === role && agent.skills.includes(ROLES[role].skill))
    .sort((a, b) => scores[b.id] - scores[a.id]);
  if (matches.length === 0) return null;
  const [agent, next] = matches;
  const compared = next
    ? `, ahead of ${next.name} at ${scores[next.id]}.`
    : ". Nobody else in this role passed the filter.";
  return {
    agent,
    reason: `${agent.name} has the best proven score for ${ROLES[role].skill}: ${scores[agent.id]}${compared}`,
  };
}
