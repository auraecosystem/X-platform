# Security baseline

## Platform API authentication
- The initial HTTP service requires a platform Bearer key of at least 32 characters for protected routes.
- The shared key is a bootstrap control only; do not treat it as multi-user authentication.
- Keep the service on loopback or a trusted private network until TLS ingress, identity-scoped authorization and distributed rate limits are deployed.
- The public health endpoint reveals only liveness.

## Secrets
- Inject secrets through a managed secret store or runtime environment.
- Never commit tokens, API keys, OAuth secrets, AWS credentials, signed URLs or private endpoint names.
- Never return credentials or upstream service URLs to clients.
- Redact credential-like fields before structured logging.

## Transport and retry semantics
- Use HTTPS for remote API endpoints.
- Keep provider base URLs in trusted deployment configuration; do not accept arbitrary upstream URLs from untrusted requests.
- X API request paths are constrained to the configured API origin and base path.
- Automatic retries are limited to GET requests. Writes are not retried unless the caller explicitly opts in and has an endpoint-appropriate idempotency strategy.
- Retry budgets are bounded and respect Retry-After when supplied.

## Speech requirements
- Authenticate and authorize every session operation.
- Resolve model aliases to server-side endpoint configuration; never accept endpoint names from clients.
- Use AWS SDK credential resolution and SigV4 on the server.
- Enforce per-principal/global concurrency, session TTL, message-size and queue limits.
- Close upstream streams on disconnect, timeout, cancellation and failure.
- Avoid logging audio and transcript content by default.

## Existing policy artifacts
api/Traffic-policy.yaml is an ngrok-specific sample with placeholder geography, disabled rate-limit enforcement and unrelated forwarding destinations. It is not an approved production policy and must not be deployed as-is.

## Operational checklist
- [ ] Replace shared platform key with scoped identity and authorization.
- [ ] OAuth redirect URI and state validation.
- [ ] Token storage encryption and rotation.
- [ ] Distributed per-user and per-app quotas.
- [ ] Request and response size limits.
- [ ] Audit events without secrets or transcript payloads.
- [ ] Dependency/container scanning.
- [ ] Tests for path traversal, SSRF, auth bypass and retry duplication.
