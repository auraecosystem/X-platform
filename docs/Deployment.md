# Deployment guidance

X-platform is currently a library foundation, not a deployable production service. Do not deploy it as an API server until HTTP routing, authentication middleware, persistent state, health checks and operational controls exist.

## Runtime configuration
Use .env.example as a local reference only. Production secrets belong in the deployment platform's secret manager. The core does not automatically load .env files.

## Minimum future service requirements
- Node.js 20+; HTTPS termination and trusted proxy configuration.
- Authentication and authorization middleware.
- Centralized rate limiting and request-size limits.
- Structured logs with credential and personal-data redaction.
- Readiness/liveness checks and graceful shutdown.
- Persistent storage for OAuth state and speech-session metadata.
- Metrics for latency, provider failures, quota rejections and active speech sessions.

## Speech deployment boundary
The SageMaker adapter must use server-side AWS credential resolution and SigV4. The endpoint must already exist and be healthy. This repository does not create, update or delete AWS resources.

## CI
GitHub Actions runs syntax checks and unit tests. A passing CI run does not certify cloud deployment readiness.
