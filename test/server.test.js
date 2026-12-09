import test from "node:test";
import assert from "node:assert/strict";
import { createApiServer } from "../src/server.js";

async function withServer(server, run) {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try { await run("http://127.0.0.1:" + address.port); }
  finally { await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
}

test("health is public and protected routes require platform bearer auth", async () => {
  const server = createApiServer({ xApiClient: { get: async () => ({ data: [] }) }, apiKey: "x".repeat(40) });
  await withServer(server, async base => {
    const health = await fetch(base + "/health");
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: "ok" });
    const denied = await fetch(base + "/v1/x/posts/search/recent?q=test");
    assert.equal(denied.status, 401);
  });
});

test("recent search validates query and proxies only the fixed X API route", async () => {
  let call;
  const server = createApiServer({
    apiKey: "x".repeat(40),
    xApiClient: { get: async (path, options) => { call = { path, options }; return { data: [{ id: "1" }] }; } }
  });
  await withServer(server, async base => {
    const invalid = await fetch(base + "/v1/x/posts/search/recent", { headers: { authorization: "Bearer " + "x".repeat(40) } });
    assert.equal(invalid.status, 400);
    const response = await fetch(base + "/v1/x/posts/search/recent?q=hello&max_results=20", { headers: { authorization: "Bearer " + "x".repeat(40) } });
    assert.equal(response.status, 200);
    assert.equal(call.path, "/tweets/search/recent");
    assert.deepEqual(call.options.query, { query: "hello", max_results: 20 });
  });
});

test("server rejects unsupported methods and invalid API keys", async () => {
  const server = createApiServer({ xApiClient: { get: async () => ({}) }, apiKey: "x".repeat(40) });
  await withServer(server, async base => {
    const method = await fetch(base + "/health", { method: "POST" });
    assert.equal(method.status, 405);
    const denied = await fetch(base + "/v1/x/posts/123", { headers: { authorization: "Bearer wrong" } });
    assert.equal(denied.status, 401);
  });
});
