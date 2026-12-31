import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  createSessionToken,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { validateLoginInput } from "@/lib/validators";

const MAX_BODY_BYTES = 2048;
const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password";

export async function POST(request) {
  try {
    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request payload is too large." },
        { status: 413 }
      );
    }

    let body;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const validation = validateLoginInput(body);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error, fieldErrors: validation.fieldErrors },
        { status: 400 }
      );
    }

    const { email, password } = validation.data;
    const sql = getDb();

    const rows = await sql`
      SELECT id, name, email, role, password_hash, created_at
      FROM app.users
      WHERE email = ${email}
      LIMIT 1
    `;

    const userRow = rows[0];
    if (!userRow) {
      return NextResponse.json(
        { error: INVALID_CREDENTIALS_MESSAGE },
        { status: 401 }
      );
    }

    const isPasswordValid = await verifyPassword(password, userRow.password_hash);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: INVALID_CREDENTIALS_MESSAGE },
        { status: 401 }
      );
    }

    // Build safe user object without password_hash
    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role,
      created_at: userRow.created_at,
    };

    const token = await createSessionToken(user);

    const response = NextResponse.json(
      { user },
      { status: 200 }
    );
    return setSessionCookie(response, token);
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again later." },
      { status: 500 }
    );
  }
}
