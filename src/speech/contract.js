export const SPEECH_MODEL_ALIASES = Object.freeze(["assemblyai-stt-3.7-realtime-agent", "assemblyai-universal-3.6-pro-streaming"]);
export function validateSpeechSessionRequest(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) return { valid: false, errors: ["Request body must be an object"] };
  if (!SPEECH_MODEL_ALIASES.includes(input.model)) errors.push("model must be a configured supported model alias");
  const audio = input.audio;
  if (!audio || typeof audio !== "object" || Array.isArray(audio)) errors.push("audio must be an object");
  else {
    if (audio.encoding !== "pcm_s16le") errors.push("audio.encoding must be pcm_s16le");
    if (audio.channels !== 1) errors.push("audio.channels must be 1");
    if (!Number.isInteger(audio.sample_rate_hz) || audio.sample_rate_hz < 8000 || audio.sample_rate_hz > 96000) errors.push("audio.sample_rate_hz must be an integer between 8000 and 96000");
    for (const key of Object.keys(audio)) if (!["encoding", "channels", "sample_rate_hz"].includes(key)) errors.push("audio." + key + " is not allowed");
  }
  if (input.metadata !== undefined) {
    if (!input.metadata || typeof input.metadata !== "object" || Array.isArray(input.metadata)) errors.push("metadata must be an object of string values");
    else { const entries = Object.entries(input.metadata); if (entries.length > 16) errors.push("metadata cannot contain more than 16 entries"); for (const [key, value] of entries) if (typeof value !== "string") errors.push("metadata." + key + " must be a string"); }
  }
  for (const key of Object.keys(input)) if (!["model", "audio", "metadata"].includes(key)) errors.push(key + " is not allowed");
  return { valid: errors.length === 0, errors };
}
