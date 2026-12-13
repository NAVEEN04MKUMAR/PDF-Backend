const HttpError = require('./httpError');

function requireFile(req, message = 'No file uploaded. Send it in the "file" form field.') {
  if (!req.file) throw new HttpError(400, message);
  return req.file;
}

function requireText(value, field, maxLength = 500) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(400, `"${field}" is required.`);
  }
  if (value.length > maxLength) {
    throw new HttpError(400, `"${field}" must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

/** Parses an optional numeric form field, falling back to a default value. */
function optionalNumber(value, field, fallback, { min = 0, max = 10000 } = {}) {
  if (value === undefined || value === null || value === '') return fallback;
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new HttpError(400, `"${field}" must be a number between ${min} and ${max}.`);
  }
  return number;
}

/** Parses a JSON array sent as a multipart/form field (or already parsed by express.json). */
function parseJsonArray(value, field) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(400, `"${field}" is required and must be a JSON array.`);
  }
  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new HttpError(400, `"${field}" must be valid JSON.`);
  }
  if (!Array.isArray(parsed)) throw new HttpError(400, `"${field}" must be a JSON array.`);
  return parsed;
}

module.exports = { requireFile, requireText, optionalNumber, parseJsonArray };
