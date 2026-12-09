import test from "node:test";
import assert from "node:assert/strict";
import { XApiClient, XApiError } from "../src/index.js";
const json = (data, status = 200) => new Response(JSON.stringify(data), { status });
test("sends bearer auth and query parameters", async () => {
 let seen; const client = new XApiClient({ bearerToken: "test-token", fetchImpl: async (url, init) => { seen = { url: String(url), init }; return json({ data: [] }); } });
 assert.deepEqual(await client.get("/tweets/search/recent", { query: { query: "from:XDevelopers", max_results: 10 } }), { data: [] });
 assert.match(seen.url, /api\\.x\\.com\\/2\\/tweets/); assert.equal(seen.init.headers.get("authorization"), "Bearer test-token");
});
test("rejects path traversal and absolute external paths", async () => {
 const client = new XApiClient({ bearerToken: "test", fetchImpl: async () => json({}) });
 await assert.rejects(() => client.get("//evil.example/path"), /absolute path/); await assert.rejects(() => client.get("/../admin"), /escapes/);
});
test("retries transient GET but does not retry POST", async () => {
 let calls = 0; const client = new XApiClient({ bearerToken: "test", maxRetries: 1, retryBaseDelayMs: 0, fetchImpl: async () => ++calls === 1 ? json({ error: "busy" }, 503) : json({ data: [] }) });
 await client.get("/tweets"); assert.equal(calls, 2);
 let posts = 0; const noRetry = new XApiClient({ bearerToken: "test", maxRetries: 2, fetchImpl: async () => { posts++; return json({ error: "busy" }, 503); } });
 await assert.rejects(() => noRetry.post("/tweets", { text: "hi" }), XApiError); assert.equal(posts, 1);
});
test("follows pagination next_token", async () => {
 const client = new XApiClient({ bearerToken: "test", fetchImpl: async url => new URL(url).searchParams.get("pagination_token") === "next" ? json({ data: [{ id: "2" }] }) : json({ data: [{ id: "1" }], meta: { next_token: "next" } }) });
 const ids = []; for await (const page of client.paginate("/tweets/search/recent", { query: { query: "test" } })) ids.push(page.data[0].id);
 assert.deepEqual(ids, ["1", "2"]);
});
