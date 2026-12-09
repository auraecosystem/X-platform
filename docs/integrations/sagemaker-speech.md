# SageMaker speech integration

## Purpose and service boundary

X-platform exposes an authenticated Node.js speech-session API. A private Python gateway in the separate
`auraecosystem/Sagemaker` repository owns the SageMaker experimental HTTP/2 bidirectional-stream SDK.
This split is intentional: the standard JavaScript SageMaker Runtime SDK documents response streaming, but
the bidirectional operation used by these STT models is provided by AWS's experimental Python SDK.

- X-platform owns public authentication, session state, quotas, WebSocket relay, event forwarding and observability.
- Sagemaker owns the private WebSocket gateway and SageMaker SDK invocation.
- AWS endpoint deployment remains an operator-managed action.
- LMLM remains independent and may consume normalized transcript events through an explicit adapter.

## Request flow

```text
Client --HTTPS--> X-platform session API
Client --WSS----> X-platform WebSocket relay
                       |
                       | private WSS + service bearer token
                       v
                Sagemaker speech_gateway.py
                       |
                       | AWS SDK / IAM SigV4 / HTTP2
                       v
                SageMaker bidirectional endpoint
```

Browser clients never receive AWS credentials, endpoint names, private gateway tokens, or SigV4 signing material.
The private gateway must not be exposed as a public API.

## Public contract

See [`api/sagemaker-speech.openapi.yaml`](../../api/sagemaker-speech.openapi.yaml).

- `POST /v1/speech/sessions`: create an authenticated session.
- `GET /v1/speech/sessions/{session_id}`: inspect session state.
- `DELETE /v1/speech/sessions/{session_id}`: terminate the session.
- `wss://.../v1/speech/sessions/{session_id}/stream`: relay mono PCM frames and normalized JSON events.

The create response returns a session-scoped `stream_token` once. Browser clients connect using the WebSocket
subprotocols `xplatform.speech.v1` and `xplatform.token.<stream_token>`; this avoids requiring browser WebSocket
support for arbitrary Authorization headers. The token is bound to one session, expires with that session, and
must not be logged or persisted. The regular platform bearer key is still required for create/get/delete HTTP calls.

The initial aliases are `assemblyai-stt-3.7-realtime-agent` and
`assemblyai-universal-3.6-pro-streaming`. Audio is signed 16-bit little-endian mono PCM. The gateway enforces
20-1000 ms frames and a configured sample rate between 8 kHz and 96 kHz; the model itself must support the
selected rate.

## X-platform configuration

Set in the X-platform service environment:

- `PUBLIC_BASE_URL`: externally reachable HTTPS origin used to construct the public WSS URL.
- `SAGEMAKER_SPEECH_GATEWAY_URL`: private `wss://` gateway URL (use `ws://127.0.0.1:8765` only for local development).
- `SPEECH_GATEWAY_TOKEN`: same high-entropy service token configured in the private gateway.
- `SPEECH_MAX_CONCURRENT_SESSIONS`: per-platform-key concurrency limit.
- `SPEECH_SESSION_TTL_SECONDS`: maximum session lifetime.

The gateway URL and token must be configured together. If they are absent, speech session creation returns 503.

## Security and operations

- Use TLS/WSS for all non-localhost service traffic.
- Restrict private gateway network ingress to X-platform.
- Use a dedicated IAM role with least-privilege `sagemaker:InvokeEndpoint` permissions for only configured endpoints.
- Configure endpoint aliases only on the server; never accept endpoint names from callers.
- Enforce bounded WebSocket message sizes, concurrency limits and session expiry.
- Never log raw audio, transcripts, bearer tokens, stream tokens or AWS credentials by default.
- The current session store is in-memory and single-process; use a shared store before multi-instance deployment.
- The current API key is a single application credential; introduce per-principal identity and authorization before multi-tenant production use.

## Verification status

The adapter, route wiring and tests are committed on the integration branch. They have not yet been run in this
environment against a live AWS endpoint. CI must pass and a private gateway smoke test must be completed before
production use.
