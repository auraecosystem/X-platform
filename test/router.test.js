import test from "node:test";
import assert from "node:assert/strict";
import { ModelRouter } from "../src/ai/router.js";
test("router uses primary provider unless fallback is explicitly enabled", async () => {
  let secondaryCalls = 0;
  const router = new ModelRouter({ providers: { primary: { complete: async () => { throw new Error("down"); } }, secondary: { complete: async () => { secondaryCalls++; return "ok"; } } }, routes: { fast: ["primary", "secondary"] } });
  await assert.rejects(() => router.complete({ route: "fast", messages: [] }), /down/);
  assert.equal(secondaryCalls, 0);
  assert.equal(await router.complete({ route: "fast", messages: [], allowFallback: true }), "ok");
  assert.equal(secondaryCalls, 1);
});
