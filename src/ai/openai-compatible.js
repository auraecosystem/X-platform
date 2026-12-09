import { ProviderError } from "../errors.js";
export class OpenAICompatibleProvider {
  constructor({ baseUrl, apiKey, model, fetchImpl = globalThis.fetch }) {
    if (!baseUrl || !apiKey || !model) throw new Error("AI gateway baseUrl, apiKey and model are required");
    const url = new URL(baseUrl);
    if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("AI gateway baseUrl must use HTTPS outside localhost");
    if (url.username || url.password || url.search || url.hash) throw new Error("AI gateway baseUrl cannot contain credentials, query or fragment");
    this.baseUrl = url.toString().replace(/\\/$/, ""); this.apiKey = apiKey; this.model = model; this.fetch = fetchImpl;
  }
  async complete({ messages, temperature, maxTokens, responseFormat, signal }) { const response = await this.send({ messages, temperature, maxTokens, responseFormat, signal, stream: false }); return response.json(); }
  async stream({ messages, temperature, maxTokens, signal }) { const response = await this.send({ messages, temperature, maxTokens, signal, stream: true }); return response.body; }
  async send({ messages, temperature, maxTokens, responseFormat, signal, stream }) {
    if (!Array.isArray(messages) || !messages.length) throw new Error("messages must be a non-empty array");
    const response = await this.fetch(this.baseUrl + "/chat/completions", { method: "POST", headers: { accept: stream ? "text/event-stream" : "application/json", authorization: "Bearer " + this.apiKey, "content-type": "application/json" }, body: JSON.stringify({ model: this.model, messages, ...(temperature === undefined ? {} : { temperature }), ...(maxTokens === undefined ? {} : { max_tokens: maxTokens }), ...(responseFormat === undefined ? {} : { response_format: responseFormat }), stream }), signal });
    if (!response.ok) throw new ProviderError("AI gateway request failed with HTTP " + response.status, { status: response.status, provider: "openai-compatible", details: (await response.text()).slice(0, 2000) });
    if (stream && !response.body) throw new ProviderError("AI gateway returned no response stream", { provider: "openai-compatible" });
    return response;
  }
}
