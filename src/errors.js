export class XApiError extends Error {
  constructor(message, { status, code, details, requestId, retryAfter } = {}) {
    super(message); this.name = "XApiError"; this.status = status; this.code = code; this.details = details; this.requestId = requestId; this.retryAfter = retryAfter;
  }
}
export class ProviderError extends Error {
  constructor(message, { status, provider, details } = {}) {
    super(message); this.name = "ProviderError"; this.status = status; this.provider = provider; this.details = details;
  }
}
