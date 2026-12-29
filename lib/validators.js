const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MAX_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 100;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 64;

/**
 * Normalizes an email address before validation or database queries.
 */
export function normalizeEmail(value) {
  if (typeof value !== "string") return "";
  return value.trim().toLowerCase();
}

/**
 * Normalizes a full name by trimming leading/trailing spaces and collapsing
 * repeated internal whitespace.
 */
export function normalizeName(value) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ");
}

/**
 * Validates registration input.
 * Returns { valid: true, data } or { valid: false, error, fieldErrors }.
 */
export function validateRegisterInput(body) {
  const fieldErrors = {};

  if (!body || typeof body !== "object") {
    return { valid: false, error: "Invalid request body.", fieldErrors };
  }

  const name = normalizeName(body.name);
  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";

  if (!name) {
    fieldErrors.name = "Full name is required.";
  } else if (name.length > MAX_NAME_LENGTH) {
    fieldErrors.name = `Full name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  }

  if (!email) {
    fieldErrors.email = "Email address is required.";
  } else if (email.length > MAX_EMAIL_LENGTH) {
    fieldErrors.email = `Email must be ${MAX_EMAIL_LENGTH} characters or fewer.`;
  } else if (!EMAIL_REGEX.test(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  if (!password) {
    fieldErrors.password = "Password is required.";
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    fieldErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
  } else if (password.length > MAX_PASSWORD_LENGTH) {
    fieldErrors.password = `Password must be ${MAX_PASSWORD_LENGTH} characters or fewer.`;
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstError = Object.values(fieldErrors)[0];
    return { valid: false, error: firstError, fieldErrors };
  }

  return {
    valid: true,
    data: { name, email, password },
  };
}

/**
 * Validates login input.
 * Returns { valid: true, data } or { valid: false, error, fieldErrors }.
 */
export function validateLoginInput(body) {
  const fieldErrors = {};

  if (!body || typeof body !== "object") {
    return { valid: false, error: "Invalid request body.", fieldErrors };
  }

  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";

  if (!email) {
    fieldErrors.email = "Email address is required.";
  } else if (email.length > MAX_EMAIL_LENGTH) {
    fieldErrors.email = `Email must be ${MAX_EMAIL_LENGTH} characters or fewer.`;
  } else if (!EMAIL_REGEX.test(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  if (!password) {
    fieldErrors.password = "Password is required.";
  } else if (password.length > MAX_PASSWORD_LENGTH) {
    fieldErrors.password = "Invalid email or password.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstError = Object.values(fieldErrors)[0];
    return { valid: false, error: firstError, fieldErrors };
  }

  return {
    valid: true,
    data: { email, password },
  };
}
