const { UseCaseError } = require("./errors");
const { today } = require("./dates");

const TYPES = {
  string: (v) => typeof v === "string",
  number: (v) => typeof v === "number" && Number.isFinite(v),
  integer: (v) => Number.isInteger(v),
};

const ISBN_DIGITS = /^(\d{9}[\dX]|\d{13})$/;
const isValidIsbn = (value) => /^[\dX-]+$/.test(value) && ISBN_DIGITS.test(value.replaceAll("-", ""));

const isRealDate = (value) => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
};

function checkField(spec, value) {
  if (!TYPES[spec.type](value)) return "type";
  if (spec.type === "string" && spec.maxLength && value.length > spec.maxLength) return "value";
  if (spec.type === "string" && spec.minLength && value.trim().length < spec.minLength) return "value";
  if (spec.enum && !spec.enum.includes(value)) return "value";
  if (spec.min !== undefined && value < spec.min) return "value";
  if (spec.max !== undefined && value > spec.max) return "value";
  if (spec.pattern && !spec.pattern.test(value)) return "value";
  if (spec.isbn && !isValidIsbn(value)) return "value";
  if (spec.isoDate && !isRealDate(value)) return "value";
  if (spec.notFuture && value > today()) return "value";
  return null;
}

/**
 * Validates dtoIn against a schema {key: {type, required, default, ...}}.
 * Returns {dtoIn with defaults, warnings}; throws invalidDtoIn when invalid.
 */
function validateDtoIn(dtoIn, schema) {
  const input = dtoIn && typeof dtoIn === "object" && !Array.isArray(dtoIn) ? dtoIn : {};
  const warnings = [];
  const unsupportedKeyList = Object.keys(input).filter((k) => !(k in schema));
  if (unsupportedKeyList.length) {
    warnings.push({ code: "unsupportedKeys", message: "DtoIn contains unsupported keys.", params: { unsupportedKeyList } });
  }
  const invalidTypeKeyMap = {};
  const invalidValueKeyMap = {};
  const missingKeyMap = {};
  const result = {};
  for (const [key, spec] of Object.entries(schema)) {
    const value = input[key];
    if (value === undefined || value === null) {
      if (spec.default !== undefined) result[key] = spec.default;
      else if (spec.required) missingKeyMap[key] = "The value of the key is missing.";
      continue;
    }
    const problem = checkField(spec, value);
    if (problem === "type") invalidTypeKeyMap[key] = `Expected ${spec.type}.`;
    else if (problem === "value") invalidValueKeyMap[key] = "The value is out of the allowed range or format.";
    else result[key] = typeof value === "string" ? value.trim() : value;
  }
  if ([invalidTypeKeyMap, invalidValueKeyMap, missingKeyMap].some((m) => Object.keys(m).length)) {
    throw new UseCaseError(400, "invalidDtoIn", "DtoIn is not valid.", { invalidTypeKeyMap, invalidValueKeyMap, missingKeyMap });
  }
  return { dtoIn: result, warnings };
}

module.exports = { validateDtoIn };
