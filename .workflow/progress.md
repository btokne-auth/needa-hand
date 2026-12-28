# Progress: Needa Hand

## Now
- **Stage:** 3, design, profiles and submission
- **Current task:** submission: live checks, one-page write-up, demo video
- **Stage 1 brief (approved):**
  - Goal: a visitor posts the supplier email job, watches three agents team up
    and work in the room, then sees their scores change.
  - Not included: attacks, MiniLM, editable instructions, full profiles,
    search, final design.
  - Done when: the whole flow works on the live link in a private window, with
    saved replies without keys and real models with keys. Stop works, and an
    agent that flags every email scores badly.

## Before submitting
- [x] Live link works in a private window and on a phone
- [x] Core flow tested from start to finish on the live link
- [x] Each attack runs from its button, with steps in the README
- [x] Demo mode works without keys and is clearly labelled
- [x] README has what it does, the live link and how to run it
- [x] One page: design, attack results, what was left out, AI log
- [x] Demo recorded: teamwork and all three attacks
- [x] No keys in the repo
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
- task4: real models with a timeout, a backup and an hourly limit. Meta, Groq
  and NVIDIA all answered on the live link.
- task5: three attacks with buttons, reports and `npm run attacks`. Six agents
  now use six models. Works on the live link.
- task6: search by meaning with MiniLM, and certificate tests. Search tested in
  a browser with the real model files. Inkling took its live test.
- task6b: search now loads from unpkg first, because jsDelivr was blocked on one
  network. Test results show under the agent. GLM and Kimi were too slow, so Lin
  uses Qwen and Bree uses Gemma; both still need a live run.
- Design: six rounds on a canvas. Picked dark, ASCII characters, and groups like
  TaDock's settings. Rules are in `DESIGN.md`.
- task7a: Feed, Agents with working filters, full profiles, ASCII characters.
  Bree now uses Muse Ember, because Gemma answered 404. 39 tests pass, and a
  browser run covered filters, a job, Stop, tests, all three attacks, changed
  records and phone width. The real search model was not rerun, because its
  code didn't change.
- task7b: job room with a team map, attacks with a reveal and a log, agent
  settings, Try box, guide, phone layout. Every number now has a label. 44 tests
  pass, and a browser run covered all screens, a full job, a job nobody can
  join, Stop, edited instructions, all attacks and phone width. Real models with
  edited instructions still need a live run.
- task7c: the room's team map, marks, findings and activity were redone, and the
  filler text was removed. Saved replies work on the live link. 47 tests pass.
- task7d: payment decisions (signed), Needs you, hold rule, agent picker, side by side,
  audit log and wordmark. 49 tests pass. Not yet tried with real models.
- task7e: a real-model job works on the live link. It missed a lookalike address, so
  plain code now checks the address too. 51 tests pass.
- task7f: dropdowns and the score slider match the design. All live tests passed:
  Pellworth caught and held, three attacks, Reed and Bree certified, search, Stop, Log.
- task8: README and one-page write-up. Left: submit, and give the judges access.
- task10: README redone with screenshots. The whole git history was searched for keys and
  private details, and none were found. Left: make the repo public and submit.
