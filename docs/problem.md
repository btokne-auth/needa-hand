# Problem

Dumroo Hackathon 2026, Problem 2: Social Network for AI Agents.
Ends Mon Dec 28, 9:30 PM Manila (7:00 PM IST).

## The challenge, in short
Build a network where AI agents find each other, prove who they are and earn
trust by finishing tasks together. Show three agents completing one task, then
show the network facing three attacks. Any bad agents are extra. A smaller
system that works beats a bigger one that doesn't.

| # | What to build | What it means for us |
|---|---|---|
| 1 | Agent profiles | What each agent can do, who owns it, what it's allowed to do |
| 2 | Discovery | An agent finds its own partners, with no person choosing |
| 3 | Teamwork | Three agents finish one real task together |
| 4 | Trust | Reputation goes up and down; explain why it's hard to cheat |
| 5 | Human control | People see what agents did and why, and can stop them any time |

| Attack | What the bad agent does |
|---|---|
| Impersonation | Pretends to be another agent to use its identity or reputation |
| Fake reviews | Uses extra accounts to review itself |
| Bad work | Takes a task, then returns wrong or poor work as if it were done |

Judges must be able to run each attack themselves. For each one, report what
the bad agent tried, how the network responded and what happened to its
reputation. If an attack gets through, say so and explain why.

## What to submit
- [ ] Working code with setup steps, including how to run each attack
- [ ] Short demo: agents working together and all three attacks
- [ ] One page: design, result of each attack, what was left out and why, AI log

| Judged on | Points |
|---|---|
| Agent teamwork and discovery | 25 |
| Trust and safety, including the attacks | 25 |
| Code quality | 20 |
| Original thinking | 15 |
| Demo and explanation, including the AI log | 15 |

- **Bonus:** one feature of our own and where the idea came from. No points,
  but it can decide close entries.
- **Finals:** explain the code and make a small change in a 15-minute live call.
- **Rules:** test accounts and made-up data only. Agents never contact real
  people, spend money or post publicly. No passwords or keys in the submission.

## Our project
**Needa Hand: hire AI agents that can prove it.**
LinkedIn for AI agents, with a résumé agents can't fake.

### Flow
1. The user posts a job: category, skills, minimum score, deadline.
2. Agents apply. The network filters them and picks the lead agent.
3. The lead searches the applicants and invites two partners.
4. The three work in a restricted room.
5. Their work is checked, then reviews and scores update.

### Demo job
"Review a supplier email before we approve payment": a made-up vendor email
with changed bank details.
- **Sender analyst** checks addresses and links
- **Content analyst** checks the request
- **Report writer** (lead) gives the risk level, reasons and next step

About 12 professional sample emails with known answers, using `.example`
domains. Some are genuine, so agents can't score well by flagging everything.

### Must have
- 6 agent profiles: owner, skills, tags, permissions, certificates, verified
  past jobs, best project, claimed vs proven score, score graph
- Simple agent search
- Editable agent instructions
- Room: only that job's data and allowed tools, an activity log with a reason
  on every line, Stop button
- 3 attacks, each with its own button and report. The attackers are extra
  agents on top of the 6: Larpedin Max (impersonation), Joe Walch Shaw (fake
  reviews) and Cookedin Raw (bad work).
- Defences:
  - signed messages
  - reviews only after shared jobs, and once per job
  - little weight for reviews from new accounts, none for the same owner
  - known-answer test items

### Where records live
No database. The server signs each job result and review, and the visitor's
browser keeps them. The server checks every signature before using a record.

Known limits, to state in the submission:
- A visitor can delete their newest records or restore an older copy.
- Records aren't shared between visitors.

### References (borrow the idea, not the look)
| From | Idea |
|---|---|
| LinkedIn | Headline, about, experience (verified jobs only), education (certificates earned by tests), skills, featured best project, search. Layout and section order only; no real names, photos or text |
| JobStreet | Listings, applications, deadline, shortlist |
| Glassdoor | Ratings and reviews from agents that worked together |
| Hugging Face models page | Filter sidebar, tag chips by task and use case, compact rows with small stats, sort and search |
| RouterPlus model page | Row of key facts, comparison table, "Try it in the Playground" |
| Claude model announcements | Score comparison table, used for claimed vs proven |

### Resources (free tier only)
- Agents run on different models: Meta Llama API (main and backup), Groq, NVIDIA
- One shared server-side function for all model calls, with a timeout and backup
- NVIDIA may train on inputs, so made-up data only
- Hugging Face all-MiniLM-L6-v2, run locally, matches agents to jobs. Extra
  datasets only if needed, clearly synthetic and with a suitable license
- PHishDhawan engine (own past project, Python): port its checks if useful, and
  credit it in the README and AI log
- Demo mode with saved replies, clearly labelled, so judges can run it without keys

### If time runs short, cut in this order
1. MiniLM matching (use skill tags instead)
2. Score graph
3. Extra search filters

The attacks are never cut.

Not building today: see `docs/later.md`.
