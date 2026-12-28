# Dumroo Hackathon

Follow the dev-workflow skill. The rules below override it for this event.

## What this is
Solo entry for the Dumroo Hackathon (24 hours, online).
Problem and project: see `docs/problem.md` (filled in at kickoff).

## Schedule (Manila time)
| When | What |
|---|---|
| Sun Dec 27, 9:30 PM | Kickoff, choose a problem |
| Mon Dec 28, 3:30 AM | Core feature working from start to finish |
| Mon Dec 28, 9:30 AM | Halfway: decide what to finish, cut the rest |
| Mon Dec 28, 5:30 PM | Code freeze: push and submit |
| Mon Dec 28, 9:30 PM | Event ends |

## Stack
Default, confirm once the problem is known:
- App: Next.js, hosted on Vercel
- Database and sign-in: Supabase, only if the problem needs it
- AI calls: one provider, called from the server only
- Free tiers only

## Stages
| Stage | What it adds | Status |
|---|---|---|
| 1 | One core flow, working and deployed | |
| 2 | The feature that makes it stand out | |
| 3 | Polish, sample data, README, submission | |

## Project rules
- Deploy in Stage 1, then keep the live link working after every task.
- Briefs are three lines: goal, not included, done when.
- Nothing new after halfway unless Stage 1 works on the live link.
- Keep keys in `.env.local` and in Vercel. Never commit them.
- Slow or failed AI calls need a clear message and a retry on screen.

## Token rules
- Read this file, `docs/problem.md` and `.workflow/progress.md` first. Open
  other files only when the task needs them.
- One chat per task. Update `.workflow/progress.md` inside each patch so the
  next chat can start from it.
- Send patches, not whole files. For errors, use only the lines that matter.
- After two failed fixes, stop and find the root cause.
