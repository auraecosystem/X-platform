import test from "node:test";
import assert from "node:assert/strict";
import { ToolRegistry } from "../src/agent/tool-registry.js";

test("tool registry validates inputs and enforces permissions", async () => {
  const registry = new ToolRegistry();
  registry.register({ name: "x.search", description: "Search posts", inputSchema: { type: "object", required: ["query"], properties: { query: { type: "string", minLength: 1 } }, additionalProperties: false }, requiredPermissions: ["x.read"], handler: async input => input.query });
  await assert.rejects(() => registry.execute("x.search", { query: "hi" }), /permissions/);
  await assert.rejects(() => registry.execute("x.search", { query: "" }, { permissions: ["x.read"] }), /validation/);
  assert.equal(await registry.execute("x.search", { query: "hi" }, { permissions: ["x.read"] }), "hi");
});

test("tool registry validates integer and rejects undeclared properties", async () => {
  const registry = new ToolRegistry();
  registry.register({ name: "math.add", inputSchema: { type: "object", required: ["count"], properties: { count: { type: "integer", minimum: 1 } }, additionalProperties: false }, handler: async input => input.count });
  assert.equal(await registry.execute("math.add", { count: 3 }), 3);
  await assert.rejects(() => registry.execute("math.add", { count: 1.5 }), /validation/);
  await assert.rejects(() => registry.execute("math.add", { count: 3, command: "shell" }), /validation/);
});
