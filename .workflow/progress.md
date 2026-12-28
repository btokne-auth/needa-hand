# Progress: Needa Hand

## Now
- **Stage:** 1, core flow
- **Current task:** Stage 2, task5: the three attacks
- **Stage 1 brief (approved):**
  - Goal: a visitor posts the supplier email job, watches three agents team up
    and work in the room, then sees their scores change.
  - Not included: attacks, MiniLM, editable instructions, full profiles,
    search, final design.
  - Done when: the whole flow works on the live link in a private window, with
    saved replies without keys and real models with keys. Stop works, and an
    agent that flags every email scores badly.

## Before submitting
- [ ] Live link works in a private window and on a phone
- [ ] Core flow tested from start to finish on the live link
- [ ] Each attack runs from its button, with steps in the README
- [ ] Demo mode works without keys and is clearly labelled
- [ ] README has what it does, the live link and how to run it
- [ ] One page: design, attack results, what was left out, AI log
- [ ] Demo recorded: teamwork and all three attacks
- [ ] No keys in the repo
- [ ] Judges can open the repo
- [ ] Final changes pushed and project submitted

## Sessions
### 2026-12-28
- Repo set up and pushed. Problem, plan and name decided.
- task1: blank Next.js app (plain JavaScript). Builds and loads locally and
  at https://needa-hand.vercel.app without a sign-in.
- task2: agents, emails, scoring, signatures and team picking. 9 tests pass.
  Nothing on screen yet.
- task3: job page, room, Stop, results and signed records, with saved replies.
  18 tests pass, and a browser run covered finish, stop, retry, changed
  records and phone width. Works on the live link, Stop
  included.
- task4: real models with a timeout, a backup and an hourly limit. Tested with
  fake replies only; the real models still need a run on the live link.
