import { createServer } from "node:http";
import { createHash, timingSafeEqual } from "node:crypto";
import { XApiError } from "./errors.js";
import { attachSpeechRoutes } from "./speech/routes.js";

function safeKeyEqual(left, right) {
  const a = createHash("sha256").update(String(left)).digest();
  const b = createHash("sha256").update(String(right)).digest();
  return timingSafeEqual(a, b);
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
function parseBearer(header) {
  if (typeof header !== "string") return null;
  const match = /^Bearer ([^\s]+)$/.exec(header);
  return match?.[1] || null;
}

export function createApiServer({ xApiClient, apiKey, speechSessionStore, speechProvider, speechTtlSeconds, speechMaxConcurrentSessions }) {
  if (!xApiClient || typeof xApiClient.get !== "function") throw new Error("xApiClient with get() is required");
  if (typeof apiKey !== "string" || apiKey.length < 32) throw new Error("X_PLATFORM_API_KEY must contain at least 32 characters");

  const server = createServer(async (request, response) => {
    let url;
    try { url = new URL(request.url, "http://localhost"); }
    catch { return sendJson(response, 400, { error: { code: "bad_request", message: "Invalid request URL" } }); }

    if (url.pathname === "/health") return sendJson(response, 200, { status: "ok" });
    if (await handleSpeechRequest(request, response, url)) return;

    if (request.method !== "GET") {
      response.setHeader("allow", "GET");
      return sendJson(response, 405, { error: { code: "method_not_allowed", message: "Only GET is supported" } });
    }

    const suppliedKey = parseBearer(request.headers.authorization);
    if (!suppliedKey || !safeKeyEqual(suppliedKey, apiKey)) {
      return sendJson(response, 401, { error: { code: "unauthorized", message: "Valid platform credentials are required" } });
    }

    try {
      if (url.pathname === "/v1/x/posts/search/recent") {
        const query = (url.searchParams.get("q") || "").trim();
        if (!query || query.length > 500) return sendJson(response, 400, { error: { code: "invalid_query", message: "q must contain 1 to 500 characters" } });
        const rawLimit = url.searchParams.get("max_results");
        const maxResults = rawLimit === null ? 10 : Number(rawLimit);
        if (!Number.isInteger(maxResults) || maxResults < 10 || maxResults > 100) {
          return sendJson(response, 400, { error: { code: "invalid_max_results", message: "max_results must be an integer from 10 to 100" } });
        }
        const result = await xApiClient.get("/tweets/search/recent", { query: { query, max_results: maxResults } });
        return sendJson(response, 200, result);
      }

      const postMatch = /^\/v1\/x\/posts\/([0-9]{1,30})$/.exec(url.pathname);
      if (postMatch) {
        const result = await xApiClient.get("/tweets/" + postMatch[1], {
          query: { "tweet.fields": "created_at,author_id,public_metrics" }
        });
        return sendJson(response, 200, result);
      }

      const userMatch = /^\/v1\/x\/users\/by\/username\/([A-Za-z0-9_]{1,15})$/.exec(url.pathname);
      if (userMatch) {
        const result = await xApiClient.get("/users/by/username/" + userMatch[1], {
          query: { "user.fields": "created_at,description,public_metrics,verified" }
        });
        return sendJson(response, 200, result);
      }

      return sendJson(response, 404, { error: { code: "not_found", message: "Route not found" } });
    } catch (error) {
      if (error instanceof XApiError) {
        const status = error.status === 429 ? 429 : error.status === 400 ? 400 : 502;
        return sendJson(response, status, {
          error: {
            code: "upstream_x_api_error",
            message: "The upstream X API request failed",
            ...(error.requestId ? { request_id: error.requestId } : {})
          }
        });
      }
      return sendJson(response, 500, { error: { code: "internal_error", message: "Internal server error" } });
    }
  });

  const handleSpeechRequest = attachSpeechRoutes(server, {
    sessionStore: speechSessionStore,
    provider: speechProvider,
    apiKey,
    ttlSeconds: speechTtlSeconds,
    maxConcurrentSessions: speechMaxConcurrentSessions
  });
  return server;
}
