function validateValue(value, schema, path) {
  const errors = [];
  const type = schema?.type;
  const actual = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
  if (type && actual !== type) errors.push(path + " must be " + type);
  if (schema?.enum && !schema.enum.some(item => Object.is(item, value))) errors.push(path + " is not an allowed value");
  if (type === "object" && value && typeof value === "object" && !Array.isArray(value)) {
    for (const key of schema.required || []) if (!(key in value)) errors.push(path + "." + key + " is required");
    for (const [key, item] of Object.entries(value)) {
      if (schema.properties?.[key]) errors.push(...validateValue(item, schema.properties[key], path + "." + key));
      else if (schema.additionalProperties === false) errors.push(path + "." + key + " is not allowed");
    }
  }
  if (type === "string" && typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(path + " is too short");
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push(path + " is too long");
  }
  return errors;
}

export class ToolRegistry {
  constructor() { this.tools = new Map(); }
  register({ name, description, inputSchema, handler, requiredPermissions = [] }) {
    if (typeof name !== "string" || !/^[a-z][a-z0-9_.-]{1,63}$/i.test(name)) throw new Error("Tool name is invalid");
    if (this.tools.has(name)) throw new Error("Tool already registered: " + name);
    if (!inputSchema || inputSchema.type !== "object") throw new Error("Tool inputSchema must describe an object");
    if (typeof handler !== "function") throw new Error("Tool handler must be a function");
    this.tools.set(name, Object.freeze({ name, description: description || "", inputSchema, handler, requiredPermissions: [...requiredPermissions] }));
  }
  list() {
    return [...this.tools.values()].map(({ name, description, inputSchema, requiredPermissions }) => ({ name, description, inputSchema, requiredPermissions }));
  }
  async execute(name, input, { permissions = [] } = {}) {
    const tool = this.tools.get(name);
    if (!tool) throw new Error("Unknown tool: " + name);
    const missing = tool.requiredPermissions.filter(permission => !permissions.includes(permission));
    if (missing.length) throw new Error("Missing tool permissions: " + missing.join(", "));
    const errors = validateValue(input, tool.inputSchema, "input");
    if (errors.length) {
      const error = new Error("Tool input validation failed: " + errors.join("; "));
      error.validationErrors = errors;
      throw error;
    }
    return tool.handler(input);
  }
}
