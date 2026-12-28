# Regression checks

| ID | Check | Steps | Expected | Last result | Date |
|---|---|---|---|---|---|
| R1 | Search loads its model | Agents, search "Is this invoice a scam?" | Results by meaning, not the "words only" note | Pass on the live link, not rerun for 7a | 2026-12-28 |
| R2 | Test results are visible | Open a profile, press Test | The result shows right under the name | Pass | 2026-12-28 |
| R3 | The lead isn't blamed for its partners | `npm test` | The lead isn't marked on tests its partners got wrong | Pass | 2026-12-28 |
| R4 | Bad work can't raise a score | Attacks, run fake reviews | Joe ends below 50 | Pass, 31 | 2026-12-28 |
| R5 | Changed records are refused | Edit `needa-hand-records` in the browser, reload | A message and a Reset button | Pass | 2026-12-28 |
| R6 | Next.js leaves AGENTS.md alone | `npm run dev`, then `git status` | No changes | Pass for task 1, not rerun | 2026-12-28 |
| R7 | No sideways scrolling on a phone | Every screen at 375 px | Nothing is cut off | Pass | 2026-12-28 |
| R8 | A rewritten agent loses its certificate | Test an agent, change its instructions, save | Shows "Not tested" until it's tested again | Pass | 2026-12-28 |
| R9 | Instructions can't add permissions | `npm test` | The model never gets another role's records | Pass | 2026-12-28 |
| R10 | Demo mode can't certify new words | Without keys: change instructions, Save and test | A message, and no certificate | Pass | 2026-12-28 |
| R11 | Only a person approves a payment, once | `npm test` | The rule can only hold. A second decision is refused | Pass | 2026-12-28 |
| R12 | The audit log finds changed records | Log, Check signatures | Says how many match, or that they don't | Pass | 2026-12-28 |
| R13 | A lookalike address the team misses gets a warning | `npm test` | A warning, and the rule holds the payment | Pass | 2026-12-28 |
