import { loadConfig } from "./config.js";
import { XApiClient } from "./x-api/client.js";
import { createApiServer } from "./server.js";

const config = loadConfig();
if (!config.xBearerToken) throw new Error("X_BEARER_TOKEN is required");
if (!config.xPlatformApiKey) throw new Error("X_PLATFORM_API_KEY is required");

const xApiClient = new XApiClient({ bearerToken: config.xBearerToken, baseUrl: config.xApiBaseUrl });
const server = createApiServer({ xApiClient, apiKey: config.xPlatformApiKey });
server.listen(config.port, config.host, () => {
  process.stdout.write("X-platform API listening on " + config.host + ":" + config.port + "\n");
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
