# X-platform

Aura Ecosystem's modular developer platform for X API access, AI model routing and optional speech integrations. This is an in-place rebuild; existing examples and documentation are retained pending a deduplication audit.

## First implementation milestone
- X API v2 HTTP client with Bearer auth, cursor pagination and bounded GET retries.
- OpenAI-compatible model gateway transport.
- Environment configuration and secret-redaction helpers.
- Validation for the existing speech-session request contract.
- Dependency-free Node.js tests and GitHub Actions CI.

## Boundaries
| Component | Responsibility | Status |
|---|---|---|
| Core | Configuration and errors | Initial implementation |
| X API Engine | X API v2 transport and pagination | Initial implementation |
| XDK | Official Python/TypeScript SDK references | Retained |
| AI Gateway | OpenAI-compatible transport | Initial implementation |
| Agent/MCP | Tool registry and agent runtime | Planned |
| Speech | Session contract and provider boundary | Contract exists; runtime adapter pending |
| LMLM | Optional adapter; no hard dependency | Planned |

X Developer API and xAI/Grok APIs are separate services with separate credentials. Never interchange their tokens.

## Requirements and verification
Node.js 20+. Run npm run verify. Tests are offline and require no API credentials.

## X API example
~~~js
import { XApiClient } from './src/index.js';
const x = new XApiClient({ bearerToken: process.env.X_BEARER_TOKEN });
const result = await x.get('/tweets/search/recent', { query: { query: 'from:XDevelopers', max_results: 10 } });
console.log(result.data ?? []);
~~~

## AI gateway example
~~~js
import { OpenAICompatibleProvider } from './src/index.js';
const provider = new OpenAICompatibleProvider({ baseUrl: process.env.AI_GATEWAY_BASE_URL, apiKey: process.env.AI_GATEWAY_API_KEY, model: process.env.AI_GATEWAY_MODEL });
const result = await provider.complete({ messages: [{ role: 'user', content: 'Summarize this.' }] });
console.log(result);
~~~

The transport does not implement provider selection, fallback or availability guarantees.

## Layout
- src/: runnable core modules; test/: deterministic tests; api/: contracts; Xdk/: X SDK docs/examples; AssemblyAI/: speech docs; docs/: architecture/security/deployment.

## Security
Never commit tokens, OAuth secrets, AWS credentials or user data. Never expose SageMaker endpoint names or AWS credentials to clients. The legacy ngrok traffic policy is not a production policy. Only GET requests are retried by default. See docs/SECURITY.md.

## Maturity
This is an early library foundation, not a production-hosted service. OAuth user-context flows, persistent speech sessions, WebSocket relay, AWS SageMaker adapter, MCP server, provider failover and end-to-end deployment tests remain unimplemented. No open-source license has been granted; do not assume reuse rights.
