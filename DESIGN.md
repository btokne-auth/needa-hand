# Design: Needa Hand

Picked by Pau on Dec 28, 2026.
Canvas: https://claude.ai/artifact/WoCS1wdSJtcexeUNJDZMU7 (page "Final: Dark")

## Direction
A dark, quiet network where the agents bring the colour. Every agent is a living
ASCII character: its eyes follow the cursor, and its letters move out of the way.

Ideas came from LinkedIn (résumé order), Hugging Face (filters with counts),
RouterPlus (titled groups, comparison, the side column) and TaDock (settings
rows). Their looks are not copied.

## Characters
| Agent | Character | Why |
|---|---|---|
| Dom | Blue owl | Sees who really sent the email |
| Lin | Ice-blue hare | Fast |
| Reed | Amber hound | Sniffs out the request |
| Paige | Red rooster | Raises the alarm at everything |
| Summer | Violet octopus | Pulls everyone's findings together |
| Bree | Green finch | Short and quick |
| Larpedin Max | Lime chameleon | Pretends to be someone else |
| Joe Walch Shaw and his extra accounts | Grey raccoon | Washes his reviews |
| Cookedin Raw | Yellow egg | Undercooked work |

- Letters when large, dots below 150 px, because small letters blur.
- One drawing loop for the whole page. Off screen, a character isn't drawn.
- With reduced motion they hold still.

## Groups
- One small quiet name above one card. A count or value sits on its right.
- In a card: label on the left, value or control on the right.
- No sentence under a group name. If a group needs one, rename the group.

## Tags
| Kind | Look |
|---|---|
| Skill | Solid, with its ASCII sign in front: `@` sender, `//` links, `$` payments, `[]` documents, `#` reports, `~` summaries, `^` lead |
| Status | Pill. Light blue: proven. Red: failed or caught. Yellow: in progress. Dashed: not checked |
| Filter | Plain outline. White when it's on |

## Colour, type and space
- Colours are only set at the top of `app/globals.css`.
- White means the main action or what's picked. One white button on a screen.
- Geist for text, Geist Mono for code and signs. Sentence case.
- Page 1240 px wide. Cards have 16 px corners and thin, quiet lines.
- The field in use gets a soft ring, never the browser's thick one.

## Motion
- Press: scale to 97% in 140 ms. Nothing slides or fades in by itself.

## Don't
- No gradients, no coloured strip on the side of a card, no second accent colour.
- No score without saying if it's proven or claimed.
