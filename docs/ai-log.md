# AI log

What AI did, what it got wrong, and what I changed or rejected. Newest at the
bottom. Part of the submission.

| Date | What AI did | What it got wrong | What I changed or rejected |
|---|---|---|---|
| 2026-12-28 | Turned my concept and requirements into a staged plan and wrote these docs | It planned before it had the problem PDF, and kept my idea of the network picking all three agents. The PDF wants an agent to find its own partners | The lead agent now picks its two partners |
| 2026-12-28 | Suggested names: Subok, Kilatis, Patunay, Provenwork | Not the playful style I was after | Rejected them and used my own names, Needa Hand and Larpedin Max. Making Max the impersonation attacker was the AI's suggestion |
| 2026-12-28 | Suggested signed records in the browser with no database | | Approved, as long as its limits are stated openly |
| 2026-12-28 | Set up the blank Next.js app | Next.js was adding its own text to `AGENTS.md` in dev mode, which could break later patches. The AI's own test caught it before I got the patch | Turned off in `next.config.mjs` |
| 2026-12-28 | Wrote the agents, sample emails, past jobs, scoring, signatures and tests | | |
| 2026-12-28 | Built the job page, the room and the saved sample replies, and tested them in a browser | | |
| 2026-12-28 | Connected the real models | It first planned key names that didn't match the ones I made | Kept my names and had the code match them |
| 2026-12-28 | Picked models for the agents | It planned to use Muse Ember for two agents | Asked for more variety. Each agent now has a different free model |
| 2026-12-28 | Built the three attacks and their defences | Its first version let the fake reviewer's score go up, and took points from the lead for a partner's bad work | It found both by running the attacks, and fixed them. I named two of the attackers after its first ideas didn't fit |
| 2026-12-28 | Built search by meaning and certificate tests | Its first version ranked Paige, the least reliable agent, first for "Is this invoice a scam?" because of her headline | It caught this while testing. Results now count the proven score too |
| 2026-12-28 | Tested the live site | The search library was blocked on my network, two of its model picks were too slow, and test results showed off screen | I noticed the missing results. It added a second library host, swapped the models and moved the message |
| 2026-12-28 | Designed the screens in several rounds | Rounds 1 and 2 were too plain. The agent pictures were seals that all looked the same, and the parts I had screenshotted from Hugging Face and RouterPlus were missing | Asked for ASCII characters, my own trademark, that react to the cursor, and a real network feel. Had the groups redone after TaDock, my own app. Tried light mode and rejected it |
| 2026-12-28 | Built the Feed, Agents and Profile screens | It picked Gemma for Bree, which answered 404 on the live link | Bree uses Muse Ember |
| 2026-12-28 | Laid out the profile numbers | A bare "100" beside a job didn't say what it measured | Had every number labelled: marks out of 100, column headings, and how much each job moved the score |
| 2026-12-28 | Built editable instructions | In demo mode a rewritten agent could earn a certificate from saved replies that never read the new words. The AI found this in its own check | Demo mode now refuses that test, and a certificate only counts for the words it was earned with |
| 2026-12-28 | Built the job room | The marks, the team map, the findings and the activity were only lists, and short descriptions filled empty space | Had the four parts redone: score cards that explain each mark, a live map, the email with the evidence marked, and steps you can open. Removed the filler |
| 2026-12-28 | Built a queue, agent picker, side-by-side answers, audit log, automatic hold rule and ASCII wordmark | The first plan could have been only decoration | Chose the six parts, and each one had to do a real job: agents advise, but only a person can approve a payment, and that decision is signed |
| 2026-12-28 | Ran a job with real models | All three agents called a lookalike address safe (pelworth.example, not pellworth.example) while scoring 100 on the hidden tests, and the page suggested Approve | Found by my live test. Plain code now compares the address with the records, warns, and suggests Hold |
| 2026-12-28 | Built the dropdowns and the score slider | It left them to the browser, which drew its own list and a broken-looking slider | I noticed the dropdown in my live test. Both now use our own style |
| 2026-12-28 | Made the demo video from the real app, replaying the answers of my two live runs | Its first render ran the app's clock faster than the film | It fixed that before sending it. The video says it's a replay |
| 2026-12-28 | Drafted the one-page write-up from this log and my live results | | |
