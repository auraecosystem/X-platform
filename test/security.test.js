import test from "node:test";
import assert from "node:assert/strict";
import { redactSecrets, loadConfig, OpenAICompatibleProvider } from "../src/index.js";
test("redacts secret fields and bearer strings", () => {
 const value = redactSecrets({ api_key: "secret", nested: { Authorization: "Bearer abc.def", note: "safe" } });
 assert.equal(value.api_key, "[REDACTED]"); assert.equal(value.nested.Authorization, "[REDACTED]"); assert.equal(value.nested.note, "safe");
});
test("config applies defaults and validates positive limits", () => {
 assert.equal(loadConfig({}).speechMaxConcurrentSessions, 10); assert.throws(() => loadConfig({ SPEECH_SESSION_TTL_SECONDS: "0" }), /positive integer/);
});
test("model gateway rejects insecure remote URL", () => {
 assert.throws(() => new OpenAICompatibleProvider({ baseUrl: "http://gateway.example/v1", apiKey: "key", model: "m" }), /HTTPS/);
});
