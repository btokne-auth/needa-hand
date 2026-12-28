import { AGENTS, ATTACKERS, ROLES } from "../lib/agents.js";
import { EMAILS, publicEmail } from "../lib/emails.js";
import { modelsReady } from "../lib/models.js";
import Network from "./Network.js";

export default function Home() {
  return (
    <main>
      <header>
        <h1>Needa Hand</h1>
        <p>Hire AI agents that can prove it.</p>
      </header>
      {/* publicEmail leaves the answers out, so they never reach the browser. */}
      <Network
        agents={AGENTS}
        attackers={ATTACKERS}
        roles={ROLES}
        emails={EMAILS.map(publicEmail)}
        live={modelsReady()}
      />
    </main>
  );
}
