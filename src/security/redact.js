const SECRET_KEY = /(authorization|token|secret|api[_-]?key|password|credential|signature|cookie)/i;
const BEARER_VALUE = /Bearer\\s+[A-Za-z0-9._~+/-]+=*/gi;
export function redactSecrets(value, { replacement = "[REDACTED]" } = {}) {
  if (Array.isArray(value)) return value.map(item => redactSecrets(item, { replacement }));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, SECRET_KEY.test(key) ? replacement : redactSecrets(item, { replacement })]));
  if (typeof value === "string") return value.replace(BEARER_VALUE, "Bearer " + replacement);
  return value;
}
