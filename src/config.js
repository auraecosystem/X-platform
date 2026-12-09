const DEFAULT_X_API_BASE_URL = "https://api.x.com/2";
function normalizeBaseUrl(value, name) {
  const url = new URL(value);
  if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error(name + " must use HTTPS outside localhost");
  if (url.username || url.password || url.search || url.hash) throw new Error(name + " must not contain credentials, query parameters or fragments");
  return url.toString().replace(/\/$/, "");
}
function positiveInteger(value, fallback) {
  if (value === undefined || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) throw new Error("Expected a positive integer configuration value");
  return parsed;
}
export function loadConfig(env = process.env) {
  const port = positiveInteger(env.PORT, 3000);
  const host = env.HOST || "127.0.0.1";
  const defaultPublicUrl = "http://127.0.0.1:" + port;
  return Object.freeze({
    xApiBaseUrl: normalizeBaseUrl(env.X_API_BASE_URL || DEFAULT_X_API_BASE_URL, "X_API_BASE_URL"),
    xBearerToken: env.X_BEARER_TOKEN || undefined,
    xPlatformApiKey: env.X_PLATFORM_API_KEY || undefined,
    aiGatewayBaseUrl: env.AI_GATEWAY_BASE_URL ? normalizeBaseUrl(env.AI_GATEWAY_BASE_URL, "AI_GATEWAY_BASE_URL") : undefined,
    aiGatewayApiKey: env.AI_GATEWAY_API_KEY || undefined,
    aiGatewayModel: env.AI_GATEWAY_MODEL || undefined,
    awsRegion: env.AWS_REGION || undefined,
    publicBaseUrl: normalizeBaseUrl(env.PUBLIC_BASE_URL || defaultPublicUrl, "PUBLIC_BASE_URL"),
    speechGatewayUrl: env.SAGEMAKER_SPEECH_GATEWAY_URL || undefined,
    speechGatewayToken: env.SPEECH_GATEWAY_TOKEN || undefined,
    host,
    port,
    speechMaxConcurrentSessions: positiveInteger(env.SPEECH_MAX_CONCURRENT_SESSIONS, 10),
    speechSessionTtlSeconds: positiveInteger(env.SPEECH_SESSION_TTL_SECONDS, 900)
  });
}
