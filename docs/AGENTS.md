# Agent integration boundary

The agent integration layer is a controlled tool registry, not an unrestricted shell or arbitrary URL proxy. Tools must declare a JSON-object input schema, a handler and required permissions. The registry validates inputs and checks permissions before calling handlers.

The current registry is an in-process primitive. An MCP server transport, OAuth-bound user identity, tool discovery over MCP, per-tool rate limiting and audit persistence are not implemented. Do not expose registered tools to untrusted clients until those controls are added.

Tool handlers must be narrowly scoped. Do not register arbitrary filesystem, network, account-administration or deployment operations without explicit authorization and input constraints.
