import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  createSessionToken,
  hashPassword,
  setSessionCookie,
} from "@/lib/auth";
import { validateRegisterInput } from "@/lib/validators";

const MAX_BODY_BYTES = 2048;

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

    const validation = validateRegisterInput(body);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error, fieldErrors: validation.fieldErrors },
        { status: 400 }
      );
    }

    const { name, email, password } = validation.data;
    const sql = getDb();

    // Check if an account with this email already exists
    const existing = await sql`
      SELECT id FROM app.users WHERE email = ${email} LIMIT 1
    `;
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    // Insert user and return only safe public columns (never password_hash)
    const inserted = await sql`
      INSERT INTO app.users (name, email, password_hash)
      VALUES (${name}, ${email}, ${passwordHash})
      RETURNING id, name, email, role, created_at
    `;

    const user = inserted[0];
    const token = await createSessionToken(user);

    const response = NextResponse.json(
      { user },
      { status: 201 }
    );
    return setSessionCookie(response, token);
  } catch (error) {
    // Handle Postgres unique constraint race condition
    if (error && error.code === "23505") {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again later." },
      { status: 500 }
    );
  }
}
