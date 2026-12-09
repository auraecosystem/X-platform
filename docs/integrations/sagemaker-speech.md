# SageMaker speech integration

## Purpose

X-platform exposes a stable, authenticated speech-session API while delegating model inference to
independently deployed Amazon SageMaker endpoints. The SageMaker project remains a separate repository
and is not vendored or copied into this repository.

## Ownership

- X-platform owns client authentication, authorization, public API compatibility, session state, quotas,
  model alias routing, WebSocket transport, event normalization, and observability.
- The Sagemaker repository owns deployment examples, model-specific inference behavior, and AWS/SageMaker
  operational guidance.
- AWS owns the managed SageMaker runtime. The customer operates the endpoint and pays the applicable
  infrastructure and model-package charges.
- LMLM remains independent. It can subscribe to normalized transcript events through an explicit adapter;
  X-platform must not require LMLM to be installed to serve speech sessions.

## Request flow

```text
Client
  | HTTPS: create session (X-platform auth)
  v
X-platform API / Session Manager
  | validate model, quota, PCM format
  v
Speech Provider Adapter
  | AWS SDK + IAM/SigV4, bidirectional HTTP/2
  v
Amazon SageMaker endpoint
  | partial/final transcript events
  v
Speech Provider Adapter -> Event Normalizer -> Client WebSocket
```

The browser or external client never receives AWS credentials, SageMaker endpoint identifiers, private
endpoint URLs, or SigV4 signing material. Do not proxy raw AWS credentials through the public API.

## Public contract

The OpenAPI 3.1 contract is in [`api/sagemaker-speech.openapi.yaml`](../../api/sagemaker-speech.openapi.yaml).

- `POST /v1/speech/sessions`: create an authenticated session and select a configured model alias.
- `GET /v1/speech/sessions/{session_id}`: inspect session state.
- `DELETE /v1/speech/sessions/{session_id}`: terminate a session.
- `wss://.../v1/speech/sessions/{session_id}/stream`: stream binary PCM frames and receive normalized JSON events.

Initial model aliases:

- `assemblyai-stt-3.7-realtime-agent`
- `assemblyai-universal-3.6-pro-streaming`

Initial audio encoding is signed 16-bit little-endian PCM, mono. Sample rate and frame duration must be validated
against the configured endpoint/model. The service must preserve frame order, apply bounded buffering and
backpressure, and handle cancellation and the model stream duration limit.

## Required adapter behavior

1. Resolve model aliases to server-side endpoint configuration; never accept arbitrary endpoint names from clients.
2. Establish SageMaker bidirectional HTTP/2 streaming with AWS SDK support and IAM/SigV4.
3. Use server-side AWS credential resolution; do not accept AWS keys in API requests.
4. Map model-specific messages into the stable events `transcript.partial`, `transcript.final`,
   `turn.end`, `session.closed`, and `error`.
5. Enforce per-user and global concurrency quotas, session TTLs, bounded queues, and request-size limits.
6. Close upstream streams on disconnect, timeout, cancellation, and all error paths.
7. Record operational metadata without logging audio, credentials, or transcript content by default.

## Configuration

Configure deployment-specific values outside source control:

- `AWS_REGION`
- `SAGEMAKER_STT_37_ENDPOINT_NAME`
- `SAGEMAKER_UNIVERSAL_36_ENDPOINT_NAME`
- `SPEECH_MAX_CONCURRENT_SESSIONS`
- `SPEECH_SESSION_TTL_SECONDS`

The endpoint must already exist and be healthy in the selected AWS region. Endpoint deployment and deletion are
operator-controlled actions; this integration does not create AWS resources automatically.

## Non-goals for this integration phase

- Consolidating the two Git repositories.
- Making LMLM a dependency of X-platform or Sagemaker.
- Adding AWS credentials or account-specific endpoint identifiers to source control.
- Deploying or changing live AWS resources.
- Depending on third-party repositories or external hosted proxy services.

## Status

This document and the OpenAPI contract establish the first integration milestone. A production adapter and
end-to-end tests remain separate implementation work and must not be considered complete until verified.
