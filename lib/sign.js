// Signatures. SERVER ONLY. Every agent has its own key, and the network has one
// for records. An agent can only sign as itself, so a borrowed name fails.
import { createHmac, createPrivateKey, createPublicKey, randomBytes, sign, verify } from "node:crypto";

// All keys come from one secret. On the live site it must be set. On your own
// computer a random one is made, so records reset when the server restarts.
function secret() {
  if (process.env.SIGNING_SECRET) return process.env.SIGNING_SECRET;
  if (process.env.VERCEL) throw new Error("SIGNING_SECRET is not set on the server.");
  globalThis.needaHandSecret ??= randomBytes(32).toString("hex");
  return globalThis.needaHandSecret;
}

// The fixed bytes that say "this is an Ed25519 private key" (PKCS8 format).
const KEY_HEADER = Buffer.from("302e020100300506032b657004220420", "hex");

function privateKey(id) {
  const seed = createHmac("sha256", secret()).update(id).digest();
  return createPrivateKey({ key: Buffer.concat([KEY_HEADER, seed]), format: "der", type: "pkcs8" });
}

// Adds a signature to data, made with signerId's key.
export function signAs(signerId, data) {
  const signature = sign(null, Buffer.from(JSON.stringify(data)), privateKey(signerId));
  return { ...data, signature: signature.toString("base64") };
}

// True only if signerId's key signed exactly this data.
export function isSignedBy(signerId, signed) {
  if (typeof signed?.signature !== "string") return false;
  const { signature, ...data } = signed;
  const key = createPublicKey(privateKey(signerId));
  return verify(null, Buffer.from(JSON.stringify(data)), key, Buffer.from(signature, "base64"));
}

// Records form a chain: each one holds the signature of the one before it, so
// editing, reordering or removing a middle record breaks the chain.
export function addRecord(records, data) {
  const prev = records.at(-1)?.signature ?? "start";
  return [...records, signAs("network", { ...data, prev })];
}

export function checkRecords(records) {
  if (!Array.isArray(records)) return false;
  return records.every(
    (record, i) =>
      isSignedBy("network", record) && record.prev === (i === 0 ? "start" : records[i - 1].signature)
  );
}
