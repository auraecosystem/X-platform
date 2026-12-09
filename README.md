# X-platform

Aura Ecosystem's modular developer platform for X API access, AI model routing and optional speech integrations. This is an in-place rebuild; existing examples and documentation are retained pending a deduplication audit.

## Implemented foundation
- X API v2 HTTP client with Bearer auth, cursor pagination and bounded GET retries.
- Small Node.js HTTP service with health endpoint, platform Bearer-key authentication and allow-listed read-only X routes.
- OpenAI-compatible model gateway transport and explicit model router; fallback is opt-in.
- Permission-gated in-process tool registry.
- Environment configuration, secret redaction and speech request validation.
- In-memory speech session lifecycle with owner scoping, concurrency limits and state transitions.
- Node built-in tests and GitHub Actions CI.

## Run locally
Node.js 20+. Set X_BEARER_TOKEN and a random X_PLATFORM_API_KEY of at least 32 characters in the process environment, then run:
~~~bash
npm run verify
npm start
~~~
The service binds to 127.0.0.1:3000 by default. It does not load .env files automatically.

## HTTP API
- GET /health — public liveness response.
- GET /v1/x/posts/search/recent?q=...&max_results=10 — protected recent post search.
- GET /v1/x/posts/{numeric_id} — protected post lookup.
- GET /v1/x/users/by/username/{username} — protected user lookup.

Protected routes require Authorization: Bearer <X_PLATFORM_API_KEY>. Only GET routes are implemented; there are no write endpoints or user-context OAuth actions in this milestone.

## Architecture boundaries
| Component | Responsibility | Status |
|---|---|---|
| Core / HTTP service | Configuration, errors, read-only routes | Initial implementation |
| X API Engine | X API v2 transport and pagination | Initial implementation |
| XDK | Official Python/TypeScript SDK references | Retained |
| AI Gateway | OpenAI-compatible transport and explicit router | Initial implementation |
| Agent/MCP | In-process permission-gated tool registry; MCP transport planned | Partial |
| Speech | Request validation and in-memory session store | Partial; no upstream stream |
| LMLM | Optional adapter; no hard dependency | Planned |

X Developer API and xAI/Grok APIs are separate services with separate credentials. Never interchange their tokens.

## Security and maturity
The service is a starter, not a production-ready public API. Deploy behind TLS termination, add persistent authentication/session storage, distributed rate limits, request-size controls, audit persistence, monitoring and security review before exposing it publicly. Never commit tokens, OAuth secrets, AWS credentials or user data. The legacy ngrok traffic policy is not a production policy. See docs/SECURITY.md and docs/Deployment.md.

## License
No open-source license has been granted. Do not assume reuse rights.
