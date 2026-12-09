import { createHash, timingSafeEqual } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";

function safeEqual(left, right) {
  const a = createHash("sha256").update(String(left)).digest();
  const b = createHash("sha256").update(String(right)).digest();
  return timingSafeEqual(a, b);
}
function ownerFor(key) {
  return "platform:" + createHash("sha256").update(key).digest("hex");
}
function sendJson(response, status, payload) {
  const body = JSON.stringify(payload ?? {});
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  response.end(body);
}
async function readJson(request, maxBytes = 16 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error("Request body too large"), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw Object.assign(new Error("Request body must be valid JSON"), { status: 400 }); }
}
function publicSession(session) {
  const { owner_id, stream_token_hash, ...safe } = session;
  return safe;
}

export function attachSpeechRoutes(server, { sessionStore, provider, apiKey, ttlSeconds = 900, maxConcurrentSessions = 10 }) {
  if (!sessionStore) return async () => false;
  const active = new Map();
  const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024, perMessageDeflate: false });

  server.on("upgrade", async (request, socket, head) => {
    let url;
    try { url = new URL(request.url, "http://localhost"); } catch { socket.destroy(); return; }
    const match = /^\/v1\/speech\/sessions\/([^/]+)\/stream$/.exec(url.pathname);
    if (!match) return;
    const protocols = (request.headers["sec-websocket-protocol"] || "").split(",").map(value => value.trim());
    const streamTokenProtocol = protocols.find(value => value.startsWith("xplatform.token."));
    const streamToken = streamTokenProtocol?.slice("xplatform.token.".length);
    const protocolValid = protocols[0] === "xplatform.speech.v1" && Boolean(streamToken);
    const sessionId = decodeURIComponent(match[1]);
    const session = sessionStore.get(sessionId, ownerFor(apiKey));
    if (!session || !provider || !protocolValid || !sessionStore.validateStreamToken(sessionId, streamToken)) {
      socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
    try {
      sessionStore.transition(sessionId, session.owner_id, "connecting");
      const upstream = await provider.connect(session);
      wss.handleUpgrade(request, socket, head, client => {
        const expiryDelay = Math.max(1, Date.parse(session.expires_at) - Date.now() - 1000);
        const expiryTimer = setTimeout(() => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({ type: "error", code: "session_expired", message: "Speech session expired", retryable: false }));
            client.close(1000, "session expired");
          }
          if (upstream.readyState === WebSocket.OPEN) upstream.close(1000, "session expired");
          const current = sessionStore.get(sessionId, session.owner_id);
          if (current && ["connecting", "streaming"].includes(current.state)) {
            try { sessionStore.close(sessionId, session.owner_id); } catch {}
          }
        }, expiryDelay);
        expiryTimer.unref?.();
        active.set(sessionId, { client, upstream, expiryTimer });
        sessionStore.transition(sessionId, session.owner_id, "streaming");
        client.on("message", (data, isBinary) => {
          if (upstream.readyState !== WebSocket.OPEN) return;
          if (isBinary) {
            if (data.length === 0 || data.length > 192 * 1024 || data.length % 2 !== 0) {
              client.close(1003, "invalid PCM frame");
              return;
            }
            upstream.send(data, { binary: true });
            return;
          }
          let control;
          try { control = JSON.parse(data.toString("utf8")); } catch { client.close(1007, "invalid control message"); return; }
          if (control?.type === "audio.end") upstream.send(JSON.stringify({ type: "audio.end" }));
          else client.close(1008, "unsupported control message");
        });
        upstream.on("message", (data, isBinary) => {
          if (client.readyState !== WebSocket.OPEN) return;
          if (isBinary) {
            client.send(data, { binary: true });
            return;
          }
          try {
            const event = JSON.parse(data.toString("utf8"));
            if (["session.ready", "transcript.partial", "transcript.final", "turn.end", "session.closed"].includes(event.type)) {
              event.session_id = sessionId;
            }
            if (["transcript.partial", "transcript.final", "turn.end"].includes(event.type) && !event.timestamp) {
              event.timestamp = new Date().toISOString();
            }
            client.send(JSON.stringify(event));
          } catch {
            client.close(1011, "invalid provider event");
          }
        });
        const cleanup = () => {
          clearTimeout(expiryTimer);
          active.delete(sessionId);
          if (upstream.readyState === WebSocket.OPEN || upstream.readyState === WebSocket.CONNECTING) upstream.close();
          if (client.readyState === WebSocket.OPEN) client.close();
          const current = sessionStore.get(sessionId, session.owner_id);
          if (current && ["connecting", "streaming"].includes(current.state)) {
            try { sessionStore.close(sessionId, session.owner_id); } catch {}
          }
        };
        client.once("close", cleanup);
        client.once("error", cleanup);
        upstream.once("close", cleanup);
        upstream.once("error", () => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({ type: "error", code: "upstream_error", message: "Speech provider connection failed", retryable: true }));
            client.close(1011, "speech provider error");
          }
        });
      });
    } catch {
      const current = sessionStore.get(sessionId, session.owner_id);
      if (current && ["created", "connecting"].includes(current.state)) {
        try { sessionStore.transition(sessionId, session.owner_id, "failed"); } catch {}
      }
      socket.write("HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n");
      socket.destroy();
    }
  });

  return async function handleSpeechRequest(request, response, url) {
    if (!url.pathname.startsWith("/v1/speech/")) return false;
    const match = url.pathname.match(/^\/v1\/speech\/sessions(?:\/([^/]+))?$/);
    if (!match) {
      sendJson(response, 404, { error: { code: "not_found", message: "Speech route not found" } });
      return true;
    }
    const bearer = /^Bearer ([^\s]+)$/.exec(request.headers.authorization || "")?.[1];
    if (!bearer || !safeEqual(bearer, apiKey)) {
      sendJson(response, 401, { error: { code: "unauthorized", message: "Valid platform credentials are required" } });
      return true;
    }
    const ownerId = ownerFor(bearer);
    try {
      if (request.method === "POST" && !match[1]) {
        if (!provider) {
          sendJson(response, 503, { error: { code: "speech_provider_unavailable", message: "SageMaker speech gateway is not configured" } });
          return true;
        }
        const body = await readJson(request);
        const session = sessionStore.create({ ownerId, request: body, ttlSeconds, maxSessionsPerOwner: maxConcurrentSessions });
        sendJson(response, 201, publicSession(session));
        return true;
      }
      if (request.method === "GET" && match[1]) {
        const session = sessionStore.get(decodeURIComponent(match[1]), ownerId);
        sendJson(response, session ? 200 : 404, session ? publicSession(session) : { error: { code: "not_found", message: "Speech session not found" } });
        return true;
      }
      if (request.method === "DELETE" && match[1]) {
        const id = decodeURIComponent(match[1]);
        const session = sessionStore.get(id, ownerId);
        if (!session) {
          sendJson(response, 404, { error: { code: "not_found", message: "Speech session not found" } });
          return true;
        }
        const pair = active.get(id);
        if (pair) {
          clearTimeout(pair.expiryTimer);
          pair.client.close(1000, "session closed");
          pair.upstream.close(1000, "session closed");
          active.delete(id);
        }
        sessionStore.close(id, ownerId);
        response.writeHead(204, { "cache-control": "no-store" });
        response.end();
        return true;
      }
      response.setHeader("allow", match[1] ? "GET, DELETE" : "POST");
      sendJson(response, 405, { error: { code: "method_not_allowed", message: "Method not allowed" } });
      return true;
    } catch (error) {
      const status = error.status || (error.validationErrors ? 400 : /concurrency limit/.test(error.message) ? 429 : 400);
      sendJson(response, status, { error: { code: status === 429 ? "rate_limited" : "invalid_request", message: error.message, ...(error.validationErrors ? { details: error.validationErrors } : {}) } });
      return true;
    }
  };
}
