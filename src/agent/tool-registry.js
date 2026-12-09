function matchesType(value, type) {
  if (!type) return true;
  if (type === "null") return value === null;
  if (type === "integer") return typeof value === "number" && Number.isSafeInteger(value);
  if (type === "number") return typeof value === "number" && Number.isFinite(value);
  if (type === "array") return Array.isArray(value);
  if (type === "object") return value !== null && typeof value === "object" && !Array.isArray(value);
  return typeof value === type;
}

function validateValue(value, schema, path) {
  const errors = [];
  if (!matchesType(value, schema?.type)) errors.push(path + " must be " + schema.type);
  if (schema?.enum && !schema.enum.some(item => Object.is(item, value))) errors.push(path + " is not an allowed value");
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(path + " is too short");
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push(path + " is too long");
    if (schema.pattern && !(new RegExp(schema.pattern)).test(value)) errors.push(path + " has an invalid format");
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(path + " is below minimum");
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(path + " is above maximum");
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push(path + " has too few items");
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(path + " has too many items");
    if (schema.items) value.forEach((item, index) => errors.push(...validateValue(item, schema.items, path + "[" + index + "]")));
  }
  if (matchesType(value, "object")) {
    for (const key of schema.required || []) if (!Object.hasOwn(value, key)) errors.push(path + "." + key + " is required");
    for (const [key, item] of Object.entries(value)) {
      if (schema.properties?.[key]) errors.push(...validateValue(item, schema.properties[key], path + "." + key));
      else if (schema.additionalProperties === false) errors.push(path + "." + key + " is not allowed");
      else if (schema.additionalProperties && typeof schema.additionalProperties === "object") errors.push(...validateValue(item, schema.additionalProperties, path + "." + key));
    }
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
    if (!Array.isArray(requiredPermissions) || requiredPermissions.some(value => typeof value !== "string" || !value)) throw new Error("requiredPermissions must be non-empty strings");
    this.tools.set(name, Object.freeze({ name, description: description || "", inputSchema, handler, requiredPermissions: [...requiredPermissions] }));
  }
  list() {
    return [...this.tools.values()].map(({ name, description, inputSchema, requiredPermissions }) => ({ name, description, inputSchema, requiredPermissions: [...requiredPermissions] }));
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
