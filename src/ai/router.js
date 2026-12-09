export class ModelRouter {
  constructor({ providers = {}, routes = {} } = {}) {
    this.providers = new Map(Object.entries(providers));
    this.routes = new Map(Object.entries(routes));
  }
  registerProvider(name, provider) {
    if (!/^[a-z][a-z0-9_-]{1,63}$/i.test(name)) throw new Error("Invalid provider name");
    if (!provider || typeof provider.complete !== "function") throw new Error("Provider must implement complete()");
    if (this.providers.has(name)) throw new Error("Provider already registered: " + name);
    this.providers.set(name, provider);
  }
  setRoute(alias, providerNames) {
    if (!Array.isArray(providerNames) || providerNames.length === 0) throw new Error("A route must contain at least one provider");
    for (const name of providerNames) if (!this.providers.has(name)) throw new Error("Unknown provider: " + name);
    this.routes.set(alias, [...providerNames]);
  }
  async complete({ route, messages, allowFallback = false, ...options }) {
    const candidates = this.routes.get(route);
    if (!candidates || candidates.length === 0) throw new Error("Unknown model route: " + route);
    const selected = allowFallback ? candidates : candidates.slice(0, 1);
    const failures = [];
    for (const name of selected) {
      try { return await this.providers.get(name).complete({ messages, ...options }); }
      catch (error) { failures.push({ provider: name, error }); if (!allowFallback) throw error; }
    }
    const error = new AggregateError(failures.map(item => item.error), "All configured model providers failed");
    error.failures = failures.map(item => ({ provider: item.provider, message: item.error?.message || "Unknown error" }));
    throw error;
  }
}
