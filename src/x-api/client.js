import { XApiError } from "../errors.js";
const RETRYABLE = new Set([429, 500, 502, 503, 504]);
function retryDelay(response, attempt, base) {
  const value = response.headers.get("retry-after");
  if (value) { const seconds = Number(value); if (Number.isFinite(seconds)) return Math.max(0, Math.min(seconds * 1000, 30000)); const date = Date.parse(value); if (Number.isFinite(date)) return Math.max(0, Math.min(date - Date.now(), 30000)); }
  return Math.min(base * (2 ** attempt), 10000);
}
function wait(ms, signal) { return new Promise((resolve, reject) => { if (signal?.aborted) return reject(signal.reason || new Error("Aborted")); const timer = setTimeout(resolve, ms); signal?.addEventListener("abort", () => { clearTimeout(timer); reject(signal.reason || new Error("Aborted")); }, { once: true }); }); }
async function parse(response) { if (response.status === 204) return null; const text = await response.text(); if (!text) return null; try { return JSON.parse(text); } catch { return { raw: text }; } }
export class XApiClient {
  constructor({ bearerToken, baseUrl = "https://api.x.com/2", fetchImpl = globalThis.fetch, maxRetries = 2, retryBaseDelayMs = 250 } = {}) {
    if (!bearerToken || typeof bearerToken !== "string") throw new Error("A non-empty X API Bearer Token is required");
    const base = new URL(baseUrl);
    if (base.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(base.hostname)) throw new Error("X API base URL must use HTTPS outside localhost");
    if (base.username || base.password || base.search || base.hash) throw new Error("X API base URL cannot contain credentials, query or fragment");
    if (typeof fetchImpl !== "function") throw new Error("Fetch implementation is required");
    if (!Number.isSafeInteger(maxRetries) || maxRetries < 0 || maxRetries > 5) throw new Error("maxRetries must be between 0 and 5");
    this.token = bearerToken; this.baseUrl = base.toString().replace(/\\/$/, ""); this.fetch = fetchImpl; this.maxRetries = maxRetries; this.retryBaseDelayMs = retryBaseDelayMs;
  }
  get(path, options = {}) { return this.request(path, { ...options, method: "GET" }); }
  post(path, body, options = {}) { return this.request(path, { ...options, method: "POST", body }); }
  async request(path, { method = "GET", query, body, headers = {}, signal, retryUnsafe = false } = {}) {
    if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) throw new Error("API path must be an absolute path relative to the configured API base");
    const url = new URL(this.baseUrl + path); const base = new URL(this.baseUrl);
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname + "/")) throw new Error("API path escapes the configured X API base URL");
    for (const [key, value] of Object.entries(query || {})) { if (value == null) continue; if (Array.isArray(value)) value.forEach(item => url.searchParams.append(key, String(item))); else url.searchParams.set(key, String(value)); }
    const verb = method.toUpperCase(); const canRetry = verb === "GET" || retryUnsafe === true; const requestHeaders = new Headers(headers);
    requestHeaders.set("accept", "application/json"); requestHeaders.set("authorization", "Bearer " + this.token);
    if (body !== undefined && !requestHeaders.has("content-type")) requestHeaders.set("content-type", "application/json");
    for (let attempt = 0; ; attempt++) {
      const response = await this.fetch(url, { method: verb, headers: requestHeaders, body: body === undefined ? undefined : JSON.stringify(body), signal });
      if (response.ok) return parse(response);
      const payload = await parse(response); const err = payload && (payload.errors?.[0] || payload.error || payload);
      if (canRetry && RETRYABLE.has(response.status) && attempt < this.maxRetries) { await wait(retryDelay(response, attempt, this.retryBaseDelayMs), signal); continue; }
      throw new XApiError(err?.message || "X API request failed with HTTP " + response.status, { status: response.status, code: err?.code, details: payload, requestId: response.headers.get("x-request-id") || undefined, retryAfter: response.headers.get("retry-after") || undefined });
    }
  }
  async *paginate(path, { query = {}, maxPages = 100, signal } = {}) {
    if (!Number.isSafeInteger(maxPages) || maxPages < 1) throw new Error("maxPages must be positive");
    let token;
    for (let page = 0; page < maxPages; page++) { const result = await this.get(path, { query: { ...query, ...(token ? { pagination_token: token } : {}) }, signal }); yield result; token = result?.meta?.next_token; if (!token) return; }
    if (token) throw new Error("Pagination stopped at maxPages=" + maxPages);
  }
}
