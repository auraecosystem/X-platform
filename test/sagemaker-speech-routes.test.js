import test from "node:test";
import assert from "node:assert/strict";
import { createApiServer } from "../src/server.js";
import { InMemorySpeechSessionStore } from "../src/speech/session-store.js";

const API_KEY = "test-platform-key-that-is-at-least-32-characters";

async function withServer(options, run) {
  const store = options.store || new InMemorySpeechSessionStore({ publicBaseUrl: "http://127.0.0.1:3000" });
  const server = createApiServer({
    xApiClient: { get: async () => ({ data: [] }) },
    apiKey: API_KEY,
    speechSessionStore: store,
    speechProvider: options.provider === false ? null : { connect: async () => ({}) },
    speechTtlSeconds: 60,
    speechMaxConcurrentSessions: 3
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try { await run("http://127.0.0.1:" + address.port); }
  finally { await new Promise(resolve => server.close(resolve)); }
}

const validBody = {
  model: "assemblyai-stt-3.7-realtime-agent",
  audio: { encoding: "pcm_s16le", channels: 1, sample_rate_hz: 16000 }
};

test("speech session lifecycle is authenticated and hides owner identity", async () => {
  await withServer({}, async base => {
    const created = await fetch(base + "/v1/speech/sessions", {
      method: "POST",
      headers: { authorization: "Bearer " + API_KEY, "content-type": "application/json" },
      body: JSON.stringify(validBody)
    });
    assert.equal(created.status, 201);
    const session = await created.json();
    assert.equal(session.model, validBody.model);
    assert.equal(session.state, "created");
    assert.equal(typeof session.stream_token, "string");
    assert.ok(session.stream_token.length >= 32);
    assert.equal("owner_id" in session, false);
    assert.equal("stream_token_hash" in session, false);

    const fetched = await fetch(base + "/v1/speech/sessions/" + session.session_id, {
      headers: { authorization: "Bearer " + API_KEY }
    });
    assert.equal(fetched.status, 200);
    const fetchedSession = await fetched.json();\n    assert.equal(fetchedSession.session_id, session.session_id);\n    assert.equal("stream_token" in fetchedSession, false);

    const deleted = await fetch(base + "/v1/speech/sessions/" + session.session_id, {
      method: "DELETE",
      headers: { authorization: "Bearer " + API_KEY }
    });
    assert.equal(deleted.status, 204);
  });
});

test("speech session creation rejects invalid requests and missing credentials", async () => {
  await withServer({}, async base => {
    const unauthorized = await fetch(base + "/v1/speech/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(validBody)
    });
    assert.equal(unauthorized.status, 401);

    const invalid = await fetch(base + "/v1/speech/sessions", {
      method: "POST",
      headers: { authorization: "Bearer " + API_KEY, "content-type": "application/json" },
      body: JSON.stringify({ ...validBody, endpoint: "untrusted-endpoint" })
    });
    assert.equal(invalid.status, 400);
  });
});

test("speech session creation reports an unconfigured provider", async () => {
  await withServer({ provider: false }, async base => {
    const response = await fetch(base + "/v1/speech/sessions", {
      method: "POST",
      headers: { authorization: "Bearer " + API_KEY, "content-type": "application/json" },
      body: JSON.stringify(validBody)
    });
    assert.equal(response.status, 503);
  });
});
