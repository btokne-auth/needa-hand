// Finds what an agent is pointing at: web addresses and account numbers that
// are in its reason AND in the email. Only risky findings point at something.
const CLUES = /[a-z0-9-]+(?:\.[a-z0-9-]+)*\.example|(?<![\w-])\d{4}(?!\w)/gi;

export function cluesIn(finding, email) {
  if (!finding.risky) return [];
  const text = `${email.from} ${email.replyTo} ${email.subject} ${email.body}`.toLowerCase();
  const inEmail = new Set(text.match(CLUES));
  return [...new Set(finding.reason.toLowerCase().match(CLUES))].filter((clue) => inEmail.has(clue));
}

// Splits a text around the clues: [{ text, clue }], where clue is null for the
// plain parts in between.
export function splitByClues(text, clues) {
  if (clues.length === 0) return [{ text, clue: null }];
  const parts = [];
  let at = 0;
  for (const match of text.matchAll(CLUES)) {
    const clue = match[0].toLowerCase();
    if (!clues.includes(clue)) continue;
    parts.push({ text: text.slice(at, match.index), clue: null }, { text: match[0], clue });
    at = match.index + match[0].length;
  }
  return [...parts, { text: text.slice(at), clue: null }].filter((part) => part.text);
}
