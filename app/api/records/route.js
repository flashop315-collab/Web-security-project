import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

const ALLOWED_GRADES = ["A+", "A", "B", "C", "D", "F"];
const ALLOWED_CATEGORIES = ["ssl", "headers", "dns", "reliability"];
const ALLOWED_STATUSES = ["pass", "warn", "fail"];
const DOMAIN_REGEX = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const MAX_BODY_BYTES = 8192;

function computeGrade(score) {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  if (score >= 40) return "D";
  return "F";
}

function validateRecordInput(body) {
  if (!body || typeof body !== "object") {
    return { valid: false, error: "Invalid request body." };
  }

  const domain =
    typeof body.domain === "string" ? body.domain.trim().toLowerCase() : "";
  if (!domain || domain.length > 255 || !DOMAIN_REGEX.test(domain)) {
    return { valid: false, error: "Please provide a valid public domain name." };
  }

  const score = Number(body.overall_score ?? 0);
  if (!Number.isInteger(score) || score < 0 || score > 100) {
    return {
      valid: false,
      error: "overall_score must be an integer between 0 and 100.",
    };
  }

  const grade =
    typeof body.grade === "string"
      ? body.grade.trim().toUpperCase()
      : computeGrade(score);
  if (!ALLOWED_GRADES.includes(grade)) {
    return { valid: false, error: "Invalid grade value." };
  }

  const httpStatus = body.http_status == null ? null : Number(body.http_status);
  if (
    httpStatus !== null &&
    (!Number.isInteger(httpStatus) || httpStatus < 100 || httpStatus > 599)
  ) {
    return { valid: false, error: "http_status must be between 100 and 599." };
  }

  const responseTimeMs =
    body.response_time_ms == null ? null : Number(body.response_time_ms);
  if (
    responseTimeMs !== null &&
    (!Number.isInteger(responseTimeMs) || responseTimeMs < 0)
  ) {
    return { valid: false, error: "response_time_ms must be 0 or greater." };
  }

  const checks = Array.isArray(body.checks) ? body.checks : [];
  for (const check of checks) {
    if (!check || typeof check !== "object") {
      return { valid: false, error: "Each check must be an object." };
    }
    if (!ALLOWED_CATEGORIES.includes(check.category)) {
      return { valid: false, error: "Invalid check category." };
    }
    if (!ALLOWED_STATUSES.includes(check.status)) {
      return { valid: false, error: "Invalid check status." };
    }
    if (typeof check.check_key !== "string" || !check.check_key.trim()) {
      return { valid: false, error: "Each check requires a check_key." };
    }
    if (typeof check.title !== "string" || !check.title.trim()) {
      return { valid: false, error: "Each check requires a title." };
    }
    if (typeof check.details !== "string") {
      return { valid: false, error: "Each check requires details." };
    }
  }

  return {
    valid: true,
    data: {
      domain,
      resolved_ip:
        typeof body.resolved_ip === "string"
          ? body.resolved_ip.trim().slice(0, 64)
          : null,
      overall_score: score,
      grade,
      http_status: httpStatus,
      response_time_ms: responseTimeMs,
      ssl_valid: Boolean(body.ssl_valid),
      ssl_issuer:
        typeof body.ssl_issuer === "string"
          ? body.ssl_issuer.trim().slice(0, 255)
          : null,
      ssl_expires_at:
        typeof body.ssl_expires_at === "string" ? body.ssl_expires_at : null,
      summary_json:
        body.summary_json && typeof body.summary_json === "object"
          ? body.summary_json
          : null,
      checks,
    },
  };
}

export async function POST(request) {
  try {
    const session = await getSession(request);
    if (!session || !session.sub) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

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
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const validation = validateRecordInput(body);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // Future step: run passive scanner engine from lib/scanner/ here.
    const record = validation.data;
    const sql = getDb();

    // 1. Insert parent row into app.scans first
    const insertedScans = await sql`
      INSERT INTO app.scans (
        user_id,
        domain,
        resolved_ip,
        overall_score,
        grade,
        http_status,
        response_time_ms,
        ssl_valid,
        ssl_issuer,
        ssl_expires_at,
        summary_json
      )
      VALUES (
        ${Number(session.sub)},
        ${record.domain},
        ${record.resolved_ip},
        ${record.overall_score},
        ${record.grade},
        ${record.http_status},
        ${record.response_time_ms},
        ${record.ssl_valid},
        ${record.ssl_issuer},
        ${record.ssl_expires_at},
        ${record.summary_json ? JSON.stringify(record.summary_json) : null}::jsonb
      )
      RETURNING
        id, user_id, domain, resolved_ip, overall_score, grade,
        http_status, response_time_ms, ssl_valid, ssl_issuer,
        ssl_expires_at, summary_json, created_at
    `;

    const savedScan = insertedScans[0];

    // 2. Insert child rows into app.scan_checks using savedScan.id
    const savedChecks = [];
    for (const check of record.checks) {
      const rows = await sql`
        INSERT INTO app.scan_checks (
          scan_id,
          category,
          check_key,
          title,
          status,
          details,
          recommendation
        )
        VALUES (
          ${savedScan.id},
          ${check.category},
          ${check.check_key.trim().slice(0, 60)},
          ${check.title.trim().slice(0, 120)},
          ${check.status},
          ${check.details},
          ${typeof check.recommendation === "string" ? check.recommendation : null}
        )
        RETURNING
          id, scan_id, category, check_key, title,
          status, details, recommendation, created_at
      `;
      savedChecks.push(rows[0]);
    }

    return NextResponse.json(
      { scan: savedScan, checks: savedChecks },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/records failed:", {
      code: error?.code ?? "UNKNOWN",
      message: error?.message ?? "Unknown error",
    });
    return NextResponse.json(
      { error: "Could not save scan record. Please try again later." },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    const session = await getSession(request);
    if (!session || !session.sub) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const sql = getDb();
    const isAdmin = session.role === "admin";

    const scans = isAdmin
      ? await sql`
          SELECT
            id, user_id, domain, resolved_ip, overall_score, grade,
            http_status, response_time_ms, ssl_valid, ssl_issuer,
            ssl_expires_at, summary_json, created_at
          FROM app.scans
          ORDER BY created_at DESC, id DESC
          LIMIT 20
        `
      : await sql`
          SELECT
            id, user_id, domain, resolved_ip, overall_score, grade,
            http_status, response_time_ms, ssl_valid, ssl_issuer,
            ssl_expires_at, summary_json, created_at
          FROM app.scans
          WHERE user_id = ${Number(session.sub)}
          ORDER BY created_at DESC, id DESC
          LIMIT 20
        `;

    return NextResponse.json({ records: scans }, { status: 200 });
  } catch (error) {
    console.error("GET /api/records failed:", {
      code: error?.code ?? "UNKNOWN",
      message: error?.message ?? "Unknown error",
    });
    return NextResponse.json(
      { error: "Could not load scan records. Please try again later." },
      { status: 500 }
    );
  }
}
