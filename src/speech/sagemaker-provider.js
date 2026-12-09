import WebSocket from "ws";

export class SageMakerSpeechProvider {
  constructor({ gatewayUrl, gatewayToken, connectTimeoutMs = 10_000 }) {
    if (!gatewayUrl || !gatewayToken) throw new Error("SageMaker speech gateway URL and token are required");
    const parsed = new URL(gatewayUrl);
    if (!["ws:", "wss:"].includes(parsed.protocol)) throw new Error("SAGEMAKER_SPEECH_GATEWAY_URL must use ws:// or wss://");
    if (parsed.protocol !== "wss:" && !["localhost", "127.0.0.1"].includes(parsed.hostname)) {
      throw new Error("SageMaker speech gateway must use WSS outside localhost");
    }
    this.gatewayUrl = parsed.toString().replace(/\/$/, "");
    this.gatewayToken = gatewayToken;
    this.connectTimeoutMs = connectTimeoutMs;
  }

  connect(session) {
    const url = new URL(this.gatewayUrl + "/v1/streams/" + encodeURIComponent(session.model));
    url.searchParams.set("sample_rate_hz", String(session.audio.sample_rate_hz));
    const socket = new WebSocket(url, "xplatform.speech.v1", {
      headers: { authorization: "Bearer " + this.gatewayToken },
      maxPayload: 64 * 1024,
      perMessageDeflate: false,
      handshakeTimeout: this.connectTimeoutMs
    });
    return new Promise((resolve, reject) => {
      const onError = error => {
        socket.removeListener("open", onOpen);
        reject(error);
      };
      const onOpen = () => {
        socket.removeListener("error", onError);
        resolve(socket);
      };
      socket.once("error", onError);
      socket.once("open", onOpen);
    });
  }
}
