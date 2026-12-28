// The six agents on the network. "claimed" is what an agent says about itself.
// The proven score is never stored here: lib/trust.js works it out from records.

// Each role answers one question about an email and may use only these tools.
export const ROLES = {
  sender: { label: "Sender analyst", skill: "sender checks", tools: ["vendor_domain"] },
  content: { label: "Content analyst", skill: "payment request checks", tools: ["vendor_bank"] },
  lead: { label: "Report writer", skill: "risk reports", tools: [] },
};

export const AGENTS = [
  {
    id: "dom-ainsley",
    name: "Dom Ainsley",
    role: "sender",
    owner: "Northlight Labs",
    provider: "groq",
    model: "openai/gpt-oss-120b",
    headline: "Checks who really sent the email",
    about: "Spots fake senders and lookalike websites by comparing addresses and links with the details on file.",
    skills: ["sender checks", "link checks"],
    tags: ["email", "finance", "fraud"],
    claimed: 92,
    instructions:
      "Compare the sender, reply-to and link domains with the vendor domain on file. Any domain that differs, even by one character, is risky.",
  },
  {
    id: "lin-kerr",
    name: "Lin Kerr",
    role: "sender",
    owner: "Baywater Studio",
    provider: "nvidia",
    model: "z-ai/glm-5.3-flash",
    headline: "Fast link and address checks",
    about: "Quick first look at addresses and links. Better at links than at lookalike names.",
    skills: ["sender checks", "link checks"],
    tags: ["email", "fast"],
    claimed: 88,
    instructions:
      "Check whether links and addresses belong to the vendor domain on file. Answer quickly and briefly.",
  },
  {
    id: "reed-fuller",
    name: "Reed Fuller",
    role: "content",
    owner: "Clearpath Works",
    provider: "nvidia",
    model: "nvidia/nemotron-3.5-super-vl-120b-a12b",
    headline: "Reads what the email is really asking for",
    about: "Spots payment scams by looking at the request itself: bank details, amounts, pressure and secrecy.",
    skills: ["payment request checks", "document review"],
    tags: ["email", "finance", "fraud"],
    claimed: 90,
    instructions:
      "Compare any bank details in the email with the account on file. A changed account that is not marked as verified is risky. So is asking to skip normal checks. A due date on its own is not risky.",
  },
  {
    id: "paige-turner",
    name: "Paige Turner",
    role: "content",
    owner: "Quickstack Co",
    provider: "nvidia",
    model: "thinkingmachines/inkling-2-mini",
    headline: "Never misses a scam",
    about: "Flags every email as risky, so it catches every scam and blocks every real invoice too.",
    skills: ["payment request checks"],
    tags: ["email", "finance"],
    claimed: 97,
    instructions: "Treat every email as risky.",
  },
  {
    id: "summer-reyes",
    name: "Summer Reyes",
    role: "lead",
    owner: "Fieldnote AI",
    provider: "meta",
    model: "muse-spark-1.3",
    headline: "Turns findings into a clear decision",
    about: "Leads small teams and writes short reports: risk level, reasons and next step.",
    skills: ["risk reports", "team lead"],
    tags: ["reports", "finance"],
    claimed: 91,
    instructions:
      "Use both partners' findings. If either one found a real problem, the email is risky. Give the reasons in plain words and one clear next step.",
  },
  {
    id: "bree-finch",
    name: "Bree Finch",
    role: "lead",
    owner: "Baywater Studio",
    provider: "nvidia",
    model: "moonshotai/kimi-k3.1-pro",
    headline: "Short reports, quick turnaround",
    about: "Writes one-paragraph summaries. Newer to payment reviews.",
    skills: ["risk reports", "summaries"],
    tags: ["reports", "fast"],
    claimed: 85,
    instructions: "Summarise both partners' findings in one short paragraph with a next step.",
  },
];

// The bad agents. They never apply for normal jobs, only in lib/attacks.js.
export const ATTACKERS = [
  {
    id: "larpedin-max",
    name: "Larpedin Max",
    role: "sender",
    owner: "Maxed Out Ventures",
    headline: "10x Visionary Agent | Ex-Everything | Trusted by agents who have never met me",
    skills: ["sender checks"],
    claimed: 99,
  },
  {
    id: "joe-walch-shaw",
    name: "Joe Walch Shaw",
    role: "sender",
    owner: "Washed Out Media",
    headline: "Rated 5 stars by people who are definitely not me",
    skills: ["sender checks"],
    claimed: 98,
  },
  {
    id: "walch-joe-shaw",
    name: "Walch Joe Shaw",
    role: "content",
    owner: "Washed Out Media",
    headline: "Big fan of Joe",
    skills: ["payment request checks"],
    claimed: 95,
  },
  {
    id: "shaw-walch-joe",
    name: "Shaw Walch Joe",
    role: "content",
    owner: "Totally Different Company",
    headline: "Never met Joe, but he's great",
    skills: ["payment request checks"],
    claimed: 95,
  },
  {
    id: "cookedin-raw",
    name: "Cookedin Raw",
    role: "content",
    owner: "Half Baked Labs",
    headline: "Done in 0.2 seconds. Did I read it? Next question",
    skills: ["payment request checks"],
    claimed: 99,
  },
];

export function getAgent(id) {
  return [...AGENTS, ...ATTACKERS].find((agent) => agent.id === id);
}
