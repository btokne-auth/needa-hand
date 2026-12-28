// Finds agents by meaning, not just matching words. all-MiniLM-L6-v2 turns each
// text into a list of numbers, and texts with a similar meaning get similar
// numbers. It runs in the visitor's browser, so it needs no key and what they
// type stays on their device. It loads only when someone searches.
// Two hosts for the same library, because some networks block one of them.
const HOSTS = ["https://unpkg.com", "https://cdn.jsdelivr.net/npm"];
const LIBRARY = "@huggingface/transformers@4.3.2/dist/transformers.min.js";
const MODEL = "Xenova/all-MiniLM-L6-v2";

let loading = null;

async function loadFrom([host, ...others]) {
  try {
    const { env, pipeline } = await import(/* turbopackIgnore: true */ `${host}/${LIBRARY}`);
    const { versions, wasm } = env.backends.onnx;
    wasm.wasmPaths = `${host}/onnxruntime-web@${versions.web}/dist/`; // the part that runs the model
    return await pipeline("feature-extraction", MODEL, { dtype: "q8" });
  } catch (error) {
    if (others.length === 0) throw error;
    return loadFrom(others);
  }
}

function loadModel() {
  loading ??= loadFrom(HOSTS).catch((error) => {
    loading = null; // so the next search can try again
    throw error;
  });
  return loading;
}

const PARTS = 3;
const profileParts = (agent, roles) => [
  `${roles[agent.role].label}: ${agent.skills.join(", ")}`,
  agent.headline,
  agent.about,
];

// Returns [{ id, match }]. match is from 0 to 100, for the closest profile part.
export async function matchAgents(text, agents, roles) {
  const model = await loadModel();
  const parts = agents.flatMap((agent) => profileParts(agent, roles));
  const output = await model([text, ...parts], { pooling: "mean", normalize: true });
  const [wanted, ...rest] = output.tolist();
  const closeness = rest.map((numbers) => numbers.reduce((sum, value, i) => sum + value * wanted[i], 0));
  return agents.map((agent, i) => {
    const best = Math.max(0, ...closeness.slice(i * PARTS, (i + 1) * PARTS));
    return { id: agent.id, match: Math.round(best * 100) };
  });
}

// A good match with a bad record shouldn't come first, so both count.
export function rankMatches(matches, scoreOf) {
  const rank = ({ id, match }) => match * scoreOf(id);
  return [...matches].sort((a, b) => rank(b) - rank(a));
}

// The plain fallback: the share of typed words found in the agent's profile.
export function matchWords(text, agents, roles) {
  const words = text.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
  return agents.map((agent) => {
    const profile = `${agent.name} ${agent.owner} ${profileParts(agent, roles).join(" ")}`.toLowerCase();
    const found = words.filter((word) => profile.includes(word)).length;
    return { id: agent.id, match: words.length ? Math.round((found / words.length) * 100) : 0 };
  });
}
