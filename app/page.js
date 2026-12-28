import { AGENTS, ATTACKERS, ROLES } from "../lib/agents.js";
import { EMAILS, publicEmail } from "../lib/emails.js";
import { modelsReady } from "../lib/models.js";
import Network from "./Network.js";

export default function Home() {
  // publicEmail leaves the answers out, so they never reach the browser.
  return (
    <Network
      agents={AGENTS}
      attackers={ATTACKERS}
      roles={ROLES}
      emails={EMAILS.map(publicEmail)}
      live={modelsReady()}
    />
  );
}
