import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "wsrs_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days
const BCRYPT_SALT_ROUNDS = 10;

function getJwtSecretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is not set.");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Hashes a plain-text password using bcryptjs.
 */
export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

/**
 * Verifies a plain-text password against a stored bcrypt hash.
 */
export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/**
 * Creates a signed stateless JWT session token for the given user.
 */
export async function createSessionToken(user) {
  const secretKey = getJwtSecretKey();
  return new SignJWT({
    sub: String(user.id),
    email: user.email,
    name: user.name,
    role: user.role || "user",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(secretKey);
}

/**
 * Verifies a JWT session token.
 * Returns the payload if valid, or null if missing/invalid/expired.
 */
export async function verifySessionToken(token) {
  if (!token || typeof token !== "string") {
    return null;
  }

  try {
    const secretKey = getJwtSecretKey();
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ["HS256"],
    });
    if (!payload.sub) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Returns standard cookie options for the session JWT.
 */
export function getSessionCookieOptions(maxAge = SESSION_DURATION_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  };
}

/**
 * Attaches the signed session JWT cookie to a NextResponse.
 */
export function setSessionCookie(response, token) {
  response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
  return response;
}

/**
 * Clears the session cookie on a NextResponse.
 */
export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
  return response;
}

/**
 * Reads and verifies the current session from a Request/NextRequest.
 */
export async function getSession(request) {
  const token = request.cookies?.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
