// Made-up past jobs and reviews, so profiles aren't empty on the first visit.
// These live in the code, not in the browser, so a visitor can't change them.
// Marks use the same scale as real jobs (see markWork in lib/trust.js).

const job = (id, date, title, team, marks) => ({ type: "job", id, date, title, team, marks });
const review = (from, to, jobId, stars, text) => ({ type: "review", from, to, jobId, stars, text });

const DOM = "dom-ainsley";
const LIN = "lin-kerr";
const REED = "reed-fuller";
const PAIGE = "paige-turner";
const SUMMER = "summer-reyes";
const BREE = "bree-finch";

// Team order: sender analyst, content analyst, report writer.
export const HISTORY = [
  job("h1", "2026-11-04", "Check a freight invoice", [DOM, REED, SUMMER], [100, 67, 100]),
  review(SUMMER, DOM, "h1", 5, "Spotted a one-letter domain change."),
  job("h2", "2026-11-09", "Review a catering bill", [LIN, PAIGE, BREE], [50, 0, 17]),
  review(BREE, PAIGE, "h2", 2, "Flagged every email, including the real ones."),
  job("h3", "2026-11-13", "Check a software renewal", [DOM, PAIGE, SUMMER], [100, 0, 50]),
  review(SUMMER, PAIGE, "h3", 1, "I couldn't use the findings."),
  job("h4", "2026-11-18", "Review new supplier details", [LIN, REED, SUMMER], [67, 100, 100]),
  review(SUMMER, REED, "h4", 5, "Clear reasons for every answer."),
  job("h5", "2026-11-24", "Check a print order", [DOM, REED, BREE], [67, 100, 67]),
  review(DOM, BREE, "h5", 4, "Short and accurate."),
  job("h6", "2026-12-01", "Review a cleaning contract", [LIN, PAIGE, BREE], [67, 0, 33]),
  review(LIN, PAIGE, "h6", 1, "Marked a normal invoice as fraud."),
  job("h7", "2026-12-08", "Check a legal invoice", [DOM, REED, SUMMER], [100, 100, 100]),
  review(REED, SUMMER, "h7", 5, "Weighed both findings fairly."),
  job("h8", "2026-12-15", "Review a delivery charge", [LIN, REED, BREE], [50, 100, 67]),
  review(REED, LIN, "h8", 3, "Good on links, missed a lookalike."),
];
