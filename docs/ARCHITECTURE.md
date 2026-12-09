# X-platform architecture

## Principles
1. Keep X API access independent from model inference.
2. Keep provider credentials and upstream endpoint identifiers server-side.
3. Define stable contracts before provider-specific adapters.
4. Make external integrations optional and replaceable.
5. Use small testable modules with explicit dependencies.
6. Do not claim production readiness until integration, security and deployment tests pass.

## Logical components
~~~text
Application / Agent clients
          |
X-platform API boundary (auth, quotas, validation, audit)
          |
   +------+----------------+----------------+
   |                       |                |
X API Engine            AI Gateway      Speech Sessions
   |                       |                |
X API v2             Model adapters   Speech adapter interface
                                       |
                                  SageMaker runtime

Agent/MCP and LMLM adapters connect through explicit interfaces;
neither is required by the core X API client.
~~~

## Boundaries
- X Developer API: https://api.x.com/2; X Developer API credentials only.
- xAI/Grok and other LLM providers: separate credentials, endpoints and model identifiers.
- Speech: X-platform owns public session contracts; operators own SageMaker endpoint lifecycle.
- LMLM: optional event/tool adapter, not a mandatory runtime dependency.

## Runtime status
The X API client, OpenAI-compatible transport, config, redaction and speech request validator are initial code. OAuth user-context flows, HTTP server, persistent sessions, WebSocket proxy, AWS SigV4 adapter, provider failover and MCP server remain unimplemented.
