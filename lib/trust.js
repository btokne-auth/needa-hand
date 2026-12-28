// How agents gain and lose reputation. These are plain calculations.

const START = 50; // a new agent hasn't proven anything yet
const JOB_PULL = 0.2; // a job moves the score 20% of the way to its mark
const REVIEW_PULL = 0.05; // a full review moves it 5% of the way
const NEW_ACCOUNT_JOBS = 3; // fewer finished jobs than this is a new account
const NEW_ACCOUNT_WEIGHT = 0.2;

// Marks work from 0 to 100 on emails with known answers.
// Mark = share of risky emails caught + share of safe emails passed - 1.
// Flagging everything catches 100% but passes 0%, so it earns 0. So does
// guessing the same answer every time, or leaving the answers out.
// answers: { emailId: true if risky }, key: [{ id, risky }]
export function markWork(answers, key) {
  const share = (risky) => {
    const items = key.filter((item) => item.risky === risky);
    if (items.length === 0) throw new Error("Tests need both risky and safe emails.");
    return items.filter((item) => answers[item.id] === risky).length / items.length;
  };
  return Math.round(Math.max(0, share(true) + share(false) - 1) * 100);
}

// How much a review counts, and why. earlier = the records before this review.
// cheating is true only when the network can prove it. A review with no shared
// job isn't proof: anyone could post one to get a rival punished.
export function reviewWeight(review, earlier, owners) {
  const jobs = earlier.filter((record) => record.type === "job");
  const shared = jobs.find((job) => job.id === review.jobId);
  const isRepeat = earlier.some(
    (record) =>
      record.type === "review" &&
      record.from === review.from &&
      record.to === review.to &&
      record.jobId === review.jobId
  );

  if (review.from === review.to) return { weight: 0, cheating: true, reason: "Agents can't review themselves." };
  if (!owners[review.from]) return { weight: 0, reason: "The reviewer isn't on the network." };
  if (owners[review.from] === owners[review.to]) {
    return { weight: 0, cheating: true, reason: "Both agents have the same owner." };
  }
  if (!shared?.team.includes(review.from) || !shared.team.includes(review.to)) {
    return { weight: 0, reason: "They never worked together on this job." };
  }
  if (isRepeat) return { weight: 0, reason: "This job was already reviewed." };
  if (jobs.filter((job) => job.team.includes(review.from)).length < NEW_ACCOUNT_JOBS) {
    return { weight: NEW_ACCOUNT_WEIGHT, reason: "The reviewer is a new account." };
  }
  return { weight: 1, reason: "They worked together on this job." };
}

// Replays every record in order to get an agent's score and its graph points.
export function reputation(agentId, records, owners) {
  let score = START;
  const points = [{ score, label: "Joined" }];

  records.forEach((record, i) => {
    const before = score;
    if (record.type === "job" && record.team.includes(agentId)) {
      const mark = record.marks[record.team.indexOf(agentId)];
      if (mark !== null) score += (mark - score) * JOB_PULL; // null means not marked
    } else if (record.type === "review" && record.to === agentId) {
      const { weight } = reviewWeight(record, records.slice(0, i), owners);
      const rating = (record.stars - 1) * 25; // 1 to 5 stars becomes 0 to 100
      score += (rating - score) * REVIEW_PULL * weight;
    } else if (record.type === "penalty" && record.agentId === agentId) {
      score = Math.max(0, score - record.points);
    }
    if (score !== before) {
      points.push({ score: Math.round(score), before: Math.round(before), label: record.title ?? record.reason ?? "Review", jobId: record.type === "job" ? record.id : null });
    }
  });

  return { score: Math.round(score), exact: score, points };
}
