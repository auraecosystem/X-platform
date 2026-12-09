# Deployment guidance

The repository now contains a small read-only Node.js HTTP service, but it is not yet a production-ready public API.

## Start

Requirements: Node.js 20+.

Set X_BEARER_TOKEN and X_PLATFORM_API_KEY in the runtime environment. The platform key must contain at least 32 characters. Then run npm start. The service defaults to 127.0.0.1:3000; HOST and PORT may be set explicitly.

The process does not load .env files. Use your deployment platform's secret manager. Never bake secrets into images or commit them.

## HTTP surface

- GET /health is public and returns a basic liveness response.
- GET /v1/x/posts/search/recent, GET /v1/x/posts/{id} and GET /v1/x/users/by/username/{username} require the platform Bearer key.
- Only read-only routes are exposed. No post creation, likes, follows or other user-context actions are implemented.

## Before public production deployment

- Terminate TLS at a trusted ingress and configure trusted proxy behavior.
- Replace the single shared platform key with authenticated user/app identities and scoped authorization.
- Add persistent OAuth state/token storage and rotation.
- Add distributed per-principal rate limiting and request concurrency controls.
- Add request timeouts, response-size limits, graceful shutdown and health/readiness separation.
- Add structured audit logging with secret and personal-data redaction.
- Add monitoring, alerting, dependency/container scanning and penetration testing.
- Replace the in-memory speech store with a persistent/distributed store before multi-instance use.

## Speech deployment boundary

The SageMaker adapter must use server-side AWS credential resolution and SigV4. The endpoint must already exist and be healthy. This repository does not create, update or delete AWS resources.

## CI

GitHub Actions runs syntax checks and unit tests on Node.js 20 and 22. A passing CI run does not certify cloud deployment readiness.
