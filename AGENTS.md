# Needa Hand

Follow the dev-workflow skill. The rules below override it for this event.

## What this is
Needa Hand: hire AI agents that can prove it. LinkedIn for AI agents, with a
résumé agents can't fake. Solo entry for the Dumroo Hackathon, Problem 2.
Brief and requirements: `docs/problem.md`. Not today: `docs/later.md`.

## Schedule (Manila time)
| When (Mon Dec 28) | What |
|---|---|
| 11:30 AM | Repo and docs ready |
| 2:00 PM | Stage 1 working on the live link |
| 4:00 PM | Stage 2: attacks, defences and reports |
| 5:30 PM | Code freeze. Then record the demo and submit |
| 9:30 PM | Event ends |

## Stack
- App: Next.js, hosted on Vercel
- Records: signed by the server, kept in the browser. No database
- AI calls: one server-side function with a timeout and backup. Meta Muse, Groq
  and NVIDIA; saved replies when there are no keys. Keys: `META_NEEDA_HAND`,
  `GROQ_NEEDA_HAND`, `NVIDIA_NEEDA_HAND`
- Free tiers only

## Code map
| File | What it does |
|---|---|
| `lib/agents.js` | The 6 agents, the bad agents, and what each role may use |
| `lib/emails.js` | 12 emails with answers (server only) and the hidden tests |
| `lib/history.js` | Made-up past jobs and reviews |
| `lib/sign.js` | Agent signatures and the record chain (server only) |
| `lib/trust.js` | Marks, review weights and reputation |
| `lib/team.js` | Applicants, filter, lead and partners |
| `lib/saved.js` | Saved sample replies, used without model keys (server only) |
| `lib/models.js` | The one function for real model calls, with a timeout and backup (server only) |
| `lib/job.js` | A whole job: start, work, finish, the address check, and the person's decision. Also certificates, Try and edited instructions (server only) |
| `lib/attacks.js` | The three attacks and their reports (server only) |
| `app/api/job/route.js` | The one API route for every action |
| `app/Network.js` | The page: menu, addresses like `#agents`, the records and the running job |
| `app/Feed.js` | Finished jobs, tests and attacks, built from the records |
| `app/Agents.js` | Agent list with search, filters and sorting |
| `app/Profile.js` | One agent's résumé, score graph, certificate test and Try box |
| `app/Settings.js` | Editable instructions and the fixed permissions |
| `app/Jobs.js` | The job form |
| `app/Room.js` | The running job: steps, team map, findings, report, activity, Stop |
| `app/NeedsYou.js` | What waits for a person, and the Hold and Approve buttons |
| `app/Picker.js` | The search box in the menu, with matching agents while you type |
| `app/Compare.js` | One email, two answers side by side |
| `app/Log.js` | The audit log: every record, its signature and the scores it changed |
| `app/Attacks.js` | Pick an attacker, run it, read the report |
| `app/Guide.js` | How to use it, one step at a time |
| `app/parts.js` | Small pieces every screen shares: characters, groups, tags, scores |
| `app/ascii.js` | Draws the ASCII characters |
| `app/evidence.js` | Finds what an agent points at in an email |
| `app/match.js` | Search by meaning with MiniLM, in the browser |
| `app/globals.css` | All styles. The rules behind them are in `DESIGN.md` |
| `scripts/attacks.js` | Runs the attacks in the terminal: `npm run attacks` |
| `test/` | Checks for all of the above: `npm test` |

## Stages
| Stage | What it adds | Status |
|---|---|---|
| 1 | Core flow: job, applications, team of three, room, checked work, scores | Done |
| 2 | 3 attacks with reports, defences, claimed vs proven scores | Done |
| 3 | UI direction, full profiles, search, editable instructions, README, submission | Built. Submission left |

## Project rules
- Deploy in Stage 1, then keep the live link working after every task.
- Briefs are three lines: goal, not included, done when.
- Nothing from Stage 2 until Stage 1 works on the live link.
- Simplest thing that works: few files, no unneeded packages. Pau must be able
  to explain the code and change it live.
- Never cut security checks or error handling.
- Made-up data only, with `.example` domains.
- Add a row to `docs/ai-log.md` when AI gets something wrong or a suggestion
  is changed or rejected.
- Keep keys in `.env.local` and in Vercel. Never commit them.
- Slow or failed AI calls need a clear message and a retry on screen.

## OpenCode
- Safe to hand over: agent profile text, 404 page, README draft, small styling.
- Keep out: signing, scoring, room permissions, model calls, the email answers.

## Token rules
- Read this file, `docs/problem.md` and `.workflow/progress.md` first. Open
  other files only when the task needs them.
- One chat per task. Update `.workflow/progress.md` inside each patch so the
  next chat can start from it.
- Send patches, not whole files. For errors, use only the lines that matter.
- After two failed fixes, stop and find the root cause.
