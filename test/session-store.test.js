import test from "node:test";
import assert from "node:assert/strict";
import { InMemorySpeechSessionStore } from "../src/speech/session-store.js";
test("session store enforces owner scope, transitions and concurrency", () => {
  let now = 1000;
  const store = new InMemorySpeechSessionStore({ publicBaseUrl: "https://api.example.test", now: () => now, idFactory: () => "session-12345678" });
  const request = { model: "assemblyai-stt-3.7-realtime-agent", audio: { encoding: "pcm_s16le", channels: 1, sample_rate_hz: 16000 } };
  const session = store.create({ ownerId: "user-1", request, ttlSeconds: 10, maxSessionsPerOwner: 1 });
  assert.match(session.stream_url, /^wss:/);
  assert.equal(store.get(session.session_id, "other-user"), null);
  assert.throws(() => store.create({ ownerId: "user-1", request, maxSessionsPerOwner: 1 }), /concurrency/);
  store.transition(session.session_id, "user-1", "connecting");
  store.transition(session.session_id, "user-1", "streaming");
  assert.equal(store.close(session.session_id, "user-1").state, "closed");
  assert.throws(() => store.transition(session.session_id, "user-1", "streaming"), /Invalid speech session transition/);
  now += 11000;
  assert.equal(store.get(session.session_id, "user-1"), null);
});
