import test from "node:test";
import assert from "node:assert/strict";
import { createApiServer } from "../src/server.js";
import { InMemorySpeechSessionStore } from "../src/speech/session-store.js";
import { SageMakerSpeechProvider } from "../src/speech/sagemaker-provider.js";
import { WebSocket, WebSocketServer } from "ws";

const API_KEY = "test-platform-key-that-is-at-least-32-characters";
const GATEWAY_TOKEN = "test-private-gateway-token-that-is-at-least-32-characters";

function waitForMessage(socket, predicate, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off("message", onMessage);
      reject(new Error("Timed out waiting for WebSocket message"));
    }, timeoutMs);
    const onMessage = (data, isBinary) => {
      if (isBinary) return;
      let value;
      try { value = JSON.parse(data.toString("utf8")); } catch { return; }
      if (!predicate(value)) return;
      clearTimeout(timer);
      socket.off("message", onMessage);
      resolve(value);
    };
    socket.on("message", onMessage);
  });
}

test("X-platform relays authenticated speech audio and normalized events through a mock gateway", async () => {
  const gateway = new WebSocketServer({ host: "127.0.0.1", port: 0 });
  await new Promise(resolve => gateway.once("listening", resolve));
  const gatewayAddress = gateway.address();
  const observed = { authorization: null, audio: null, ended: false };

  gateway.on("connection", (upstream, request) => {
    observed.authorization = request.headers.authorization;
    setTimeout(() => {
      if (upstream.readyState === WebSocket.OPEN) {
        upstream.send(JSON.stringify({ type: "session.ready" }));
      }
    }, 25);
    upstream.on("message", (data, isBinary) => {
      if (isBinary) {
        observed.audio = Buffer.from(data);
        upstream.send(JSON.stringify({
          type: "transcript.partial",
          text: "hello from mock gateway"
        }));
      } else {
        const control = JSON.parse(data.toString("utf8"));
        if (control.type === "audio.end") {
          observed.ended = true;
          upstream.send(JSON.stringify({
            type: "transcript.final",
            text: "hello from mock gateway"
          }));
        }
      }
    });
  });

  const store = new InMemorySpeechSessionStore({
    publicBaseUrl: "http://127.0.0.1:3000"
  });
  const provider = new SageMakerSpeechProvider({
    gatewayUrl: `ws://127.0.0.1:${gatewayAddress.port}`,
    gatewayToken: GATEWAY_TOKEN
  });
  const api = createApiServer({
    xApiClient: { get: async () => ({ data: [] }) },
    apiKey: API_KEY,
    speechSessionStore: store,
    speechProvider: provider,
    speechTtlSeconds: 60,
    speechMaxConcurrentSessions: 2
  });
  await new Promise(resolve => api.listen(0, "127.0.0.1", resolve));

  let client;
  try {
    const address = api.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/v1/speech/sessions`, {
      method: "POST",
      headers: {
        authorization: "Bearer " + API_KEY,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: "assemblyai-stt-3.7-realtime-agent",
        audio: { encoding: "pcm_s16le", channels: 1, sample_rate_hz: 16000 }
      })
    });
    assert.equal(response.status, 201);
    const session = await response.json();

    client = new WebSocket(
      `ws://127.0.0.1:${address.port}/v1/speech/sessions/${session.session_id}/stream`,
      ["xplatform.speech.v1", "xplatform.token." + session.stream_token]
    );
    await new Promise((resolve, reject) => {
      client.once("open", resolve);
      client.once("error", reject);
    });

    const ready = await waitForMessage(client, event => event.type === "session.ready");
    assert.equal(ready.session_id, session.session_id);

    const audio = Buffer.alloc(320, 7);
    const partialPromise = waitForMessage(client, event => event.type === "transcript.partial");
    client.send(audio, { binary: true });
    const partial = await partialPromise;
    assert.equal(partial.text, "hello from mock gateway");
    assert.equal(partial.session_id, session.session_id);
    assert.ok(partial.timestamp);
    assert.deepEqual(observed.audio, audio);

    const finalPromise = waitForMessage(client, event => event.type === "transcript.final");
    client.send(JSON.stringify({ type: "audio.end" }));
    const final = await finalPromise;
    assert.equal(final.text, "hello from mock gateway");
    assert.equal(final.session_id, session.session_id);
    assert.equal(observed.ended, true);
    assert.equal(observed.authorization, "Bearer " + GATEWAY_TOKEN);
  } finally {
    if (client && client.readyState !== WebSocket.CLOSED) {
      client.terminate();
    }
    await new Promise(resolve => api.close(resolve));
    await new Promise(resolve => gateway.close(resolve));
  }
});
