import test from "node:test";
import assert from "node:assert/strict";
import { validateSpeechSessionRequest } from "../src/index.js";
test("accepts supported mono PCM request", () => {
 const result = validateSpeechSessionRequest({ model: "assemblyai-stt-3.7-realtime-agent", audio: { encoding: "pcm_s16le", channels: 1, sample_rate_hz: 16000 }, metadata: { source: "web" } });
 assert.equal(result.valid, true); assert.deepEqual(result.errors, []);
});
test("rejects unconfigured model, endpoint input and invalid audio", () => {
 const result = validateSpeechSessionRequest({ model: "unknown", endpoint: "https://private.example", audio: { encoding: "wav", channels: 2, sample_rate_hz: 1000 } });
 assert.equal(result.valid, false); assert.ok(result.errors.length >= 4);
});
