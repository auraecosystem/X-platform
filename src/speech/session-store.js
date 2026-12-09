import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { validateSpeechSessionRequest } from "./contract.js";

const TRANSITIONS = Object.freeze({
  created: new Set(["connecting", "closing", "failed"]),
  connecting: new Set(["streaming", "closing", "failed"]),
  streaming: new Set(["closing", "failed"]),
  closing: new Set(["closed", "failed"]),
  closed: new Set(),
  failed: new Set()
});

export class InMemorySpeechSessionStore {
  constructor({ publicBaseUrl, now = () => Date.now(), idFactory = randomUUID, tokenFactory = () => randomBytes(32).toString("base64url") } = {}) {
    if (!publicBaseUrl) throw new Error("publicBaseUrl is required");
    const url = new URL(publicBaseUrl);
    if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("publicBaseUrl must use HTTPS outside localhost");
    this.publicBaseUrl = url.toString().replace(/\/$/, "");
    this.now = now;
    this.idFactory = idFactory;
    this.tokenFactory = tokenFactory;
    this.sessions = new Map();
  }
  create({ ownerId, request, ttlSeconds = 900, maxSessionsPerOwner = 5 }) {
    if (!ownerId || typeof ownerId !== "string") throw new Error("ownerId is required");
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds < 1) throw new Error("ttlSeconds must be positive");
    if (!Number.isSafeInteger(maxSessionsPerOwner) || maxSessionsPerOwner < 1) throw new Error("maxSessionsPerOwner must be positive");
    const validation = validateSpeechSessionRequest(request);
    if (!validation.valid) { const error = new Error("Invalid speech session request"); error.validationErrors = validation.errors; throw error; }
    this.expire();
    const active = [...this.sessions.values()].filter(session => session.owner_id === ownerId && !["closed", "failed"].includes(session.state));
    if (active.length >= maxSessionsPerOwner) throw new Error("Speech session concurrency limit exceeded");
    const id = this.idFactory();
    if (this.sessions.has(id)) throw new Error("Speech session ID collision");
    const streamToken = this.tokenFactory();
    if (typeof streamToken !== "string" || streamToken.length < 32) throw new Error("Stream token generator returned an invalid token");
    const now = this.now();
    const expiresAt = new Date(now + ttlSeconds * 1000).toISOString();
    const streamUrl = this.publicBaseUrl.replace(/^https:/, "wss:") + "/v1/speech/sessions/" + encodeURIComponent(id) + "/stream";
    const session = Object.freeze({
      session_id: id,
      owner_id: ownerId,
      stream_token_hash: createHash("sha256").update(streamToken).digest("hex"),
      model: request.model,
      audio: Object.freeze({ ...request.audio }),
      state: "created",
      stream_url: streamUrl,
      expires_at: expiresAt,
      created_at: new Date(now).toISOString()
    });
    this.sessions.set(id, session);
    return Object.freeze({ ...session, stream_token: streamToken });
  }
  get(sessionId, ownerId) {
    this.expire();
    const session = this.sessions.get(sessionId);
    return session && session.owner_id === ownerId ? session : null;
  }
  validateStreamToken(sessionId, token) {
    if (typeof token !== "string" || token.length < 32) return false;
    const session = this.get(sessionId, this.sessions.get(sessionId)?.owner_id);
    if (!session) return false;
    const supplied = Buffer.from(createHash("sha256").update(token).digest("hex"), "hex");
    const expected = Buffer.from(session.stream_token_hash, "hex");
    return supplied.length === expected.length && timingSafeEqual(supplied, expected);
  }
  transition(sessionId, ownerId, nextState) {
    const current = this.get(sessionId, ownerId);
    if (!current) throw new Error("Speech session not found");
    if (!TRANSITIONS[current.state]?.has(nextState)) throw new Error("Invalid speech session transition: " + current.state + " -> " + nextState);
    const updated = Object.freeze({ ...current, state: nextState });
    this.sessions.set(sessionId, updated);
    return updated;
  }
  close(sessionId, ownerId) {
    const current = this.get(sessionId, ownerId);
    if (!current) return null;
    if (current.state === "closed" || current.state === "failed") return current;
    if (current.state !== "closing") this.transition(sessionId, ownerId, "closing");
    return this.transition(sessionId, ownerId, "closed");
  }
  expire() {
    const now = this.now();
    for (const [id, session] of this.sessions) if (Date.parse(session.expires_at) <= now) this.sessions.delete(id);
  }
}
