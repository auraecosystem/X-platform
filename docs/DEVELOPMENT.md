# Development

Requirements: Node.js 20+ and npm. The initial core has no runtime dependencies.

## Verify
~~~bash
npm run verify
~~~

This runs syntax checks and deterministic Node tests. Tests do not contact X, xAI, AssemblyAI, AWS or external services.

## Conventions
- ES modules; no implicit CommonJS.
- Inject Fetch implementations so tests can mock network calls.
- Add provider SDKs only when a concrete adapter requires one.
- Never log authorization headers or raw audio/transcript content.
- Label capabilities as implemented, contract-only, planned or experimental.
- Add a regression test with every bug fix.

## X endpoints
Use XApiClient.get(path, { query }) for reads and post(path, body) for writes. Keep endpoint-specific validation and response typing in a service layer. Verify current X documentation and access-tier requirements before implementing wrappers.

## Model providers
Use a provider-neutral interface. Keep model IDs, credentials and base URLs configurable. OpenAI-compatible APIs do not necessarily support identical extensions.

## Speech
Implement adapters behind the speech contract. Never expose AWS credentials, SageMaker endpoint identifiers or private URLs. Verify format, buffering, backpressure and cancellation before production enablement.
