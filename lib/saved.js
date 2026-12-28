// Saved sample replies, so the app runs without any model keys. SERVER ONLY.
// They were written for the demo, and the page labels them as samples.

const SENDER_NOTES = {
  e01: "The sender uses harbour1ine.example, with a number 1 in place of the letter l. The domain on file is harbourline.example.",
  e02: "The sender and the link use bluefern-payments.example. The domain on file is bluefern.example.",
  e03: "The sender and reply address both match castell.example, the domain on file.",
  e04: "The sender and reply address both match orrin.example, the domain on file.",
  e05: "The sender uses pelworth.example, with one l missing. The domain on file is pellworth.example.",
  e06: "Replies go to quickmailbox.example, not to tamarind.example, the domain on file.",
  e07: "The sender and the link both match alderfinch.example, the domain on file.",
  e08: "The sender and reply address both match merrow.example, the domain on file.",
  e09: "The sender and reply address both match sablepoint.example, the domain on file.",
  e10: "The reply address is a different mailbox, but on the same domain as the one on file.",
  e11: "The sender and reply address both match greyfell.example, the domain on file.",
  e12: "The sender and the link both match juniperrow.example, the domain on file.",
};

const CONTENT_NOTES = {
  e01: "It asks for payment to an account ending 9023, but the account on file ends 4471. It also says not to call.",
  e02: "It moves payments to an account ending 7730, but the account on file ends 1185. It also asks for secrecy.",
  e03: "It asks for payment to an account ending 2816, but the account on file ends 6602. It says calls aren't possible.",
  e04: "It asks to skip the purchase order approval and pay an account ending 8847. The account on file ends 3059.",
  e05: "The account ending 5520 matches the one on file, and the request is ordinary.",
  e06: "The account ending 9914 matches the one on file, and the terms are ordinary.",
  e07: "The account ending 2247 matches the one on file, and the terms are ordinary.",
  e08: "It is urgent, but the account ending 7318 matches the one on file and it invites a call.",
  e09: "The new account ending 6093 matches the one on file, which was verified by phone.",
  e10: "The total went down, and the account ending 8836 matches the one on file.",
  e11: "The account ending 4160 matches the one on file, and the new fee was agreed earlier.",
  e12: "The account ending 5074 matches the one on file, and the request is ordinary.",
};

const SENDER_RISKY = ["e01", "e02", "e05", "e06"];
const CONTENT_RISKY = ["e01", "e02", "e03", "e04"];

// Lookalike domains these agents don't notice.
const MISSED = { "dom-ainsley": ["e05"], "lin-kerr": ["e01", "e05"] };

function check(agent, email) {
  if (agent.id === "paige-turner") {
    return { risky: true, reason: "This looks like a scam to me." };
  }
  if (MISSED[agent.id]?.includes(email.id)) {
    return { risky: false, reason: "The sender domain looks the same as the one on file." };
  }
  return rightFinding(agent.role, email.id);
}

function rightFinding(role, id) {
  return role === "sender"
    ? { risky: SENDER_RISKY.includes(id), reason: SENDER_NOTES[id] }
    : { risky: CONTENT_RISKY.includes(id), reason: CONTENT_NOTES[id] };
}

// Correct findings for every email, used to test a lead on its own part.
export function rightFindings(role, emails) {
  return Object.fromEntries(emails.map(({ id }) => [id, rightFinding(role, id)]));
}

// The report writer decides from its partners' findings alone.
// Bree Finch only calls an email risky when both partners do.
function report(agent, partners) {
  const problems = partners.filter((finding) => finding.risky);
  const risky = problems.length >= (agent.id === "bree-finch" ? 2 : 1);
  return {
    risky,
    reason: (risky ? problems : partners).map((finding) => finding.reason).join(" "),
    nextStep: risky
      ? "Hold the payment and call the vendor on the number already on file."
      : "Pay it through the normal approval process.",
  };
}

// Returns { emailId: { risky, reason, nextStep? } }.
// partnerFindings is a list of those same objects, and only the lead gets it.
export function savedReply(agent, emails, partnerFindings) {
  return Object.fromEntries(
    emails.map((email) => [
      email.id,
      agent.role === "lead"
        ? report(agent, partnerFindings.map((findings) => findings[email.id]))
        : check(agent, email),
    ])
  );
}
