import { loadConfig } from "./config.js";
import { XApiClient } from "./x-api/client.js";
import { createApiServer } from "./server.js";
import { InMemorySpeechSessionStore } from "./speech/session-store.js";
import { SageMakerSpeechProvider } from "./speech/sagemaker-provider.js";

const config = loadConfig();
if (!config.xBearerToken) throw new Error("X_BEARER_TOKEN is required");
if (!config.xPlatformApiKey) throw new Error("X_PLATFORM_API_KEY is required");
if (Boolean(config.speechGatewayUrl) !== Boolean(config.speechGatewayToken)) {
  throw new Error("SAGEMAKER_SPEECH_GATEWAY_URL and SPEECH_GATEWAY_TOKEN must be configured together");
}

const xApiClient = new XApiClient({ bearerToken: config.xBearerToken, baseUrl: config.xApiBaseUrl });
const speechSessionStore = new InMemorySpeechSessionStore({ publicBaseUrl: config.publicBaseUrl });
const speechProvider = config.speechGatewayUrl
  ? new SageMakerSpeechProvider({ gatewayUrl: config.speechGatewayUrl, gatewayToken: config.speechGatewayToken })
  : null;
const server = createApiServer({
  xApiClient,
  apiKey: config.xPlatformApiKey,
  speechSessionStore,
  speechProvider,
  speechTtlSeconds: config.speechSessionTtlSeconds,
  speechMaxConcurrentSessions: config.speechMaxConcurrentSessions
});
server.listen(config.port, config.host, () => {
  process.stdout.write("X-platform API listening on " + config.host + ":" + config.port + "\n");
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
