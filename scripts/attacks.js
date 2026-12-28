// Runs all three attacks in the terminal, without any keys: npm run attacks
import { runAttack } from "../lib/attacks.js";

const change = ({ name, before, after }) => `${name}: ${before} to ${after}`;

for (const name of ["impersonation", "fake-reviews", "bad-work"]) {
  const { log, report } = await runAttack(name, []);
  console.log(`\n=== ${report.title}: ${report.blocked ? "blocked" : "partly got through"} ===`);
  for (const { who, what, why } of log) console.log(`- ${who}: ${what}. (${why})`);
  console.log(`\nTried: ${report.tried}`);
  console.log(`Response: ${report.responded}`);
  console.log(`Scores: ${[report.attacker, ...report.others].map(change).join(", ")}`);
  console.log(`Not stopped: ${report.limits}`);
}
