import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { runDomainScan } from "@/lib/scanner";

const MAX_BODY_BYTES = 1024;
const MAX_SCANS_PER_HOUR = 15;

export async function POST(request) {
  try {
    const session = await getSession(request);
    if (!session || !session.sub) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const userId = Number(session.sub);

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

    const sql = getDb();

    // Simple DB-backed rate limit: max 15 scans per user per hour
    const recentRows = await sql`
      SELECT COUNT(*)::int AS count
      FROM app.scans
      WHERE user_id = ${userId}
        AND created_at >= now() - interval '1 hour'
    `;
    if ((recentRows[0]?.count ?? 0) >= MAX_SCANS_PER_HOUR) {
      return NextResponse.json(
        {
          error: `Rate limit reached (${MAX_SCANS_PER_HOUR} scans per hour). Please wait a little before scanning again.`,
        },
        { status: 429 }
      );
    }

    // Run SSRF-safe passive checks
    const result = await runDomainScan(body?.domain);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const { scan, checks } = result;

    // 1. Insert parent row in app.scans first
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
        ${userId},
        ${scan.domain},
        ${scan.resolved_ip},
        ${scan.overall_score},
        ${scan.grade},
        ${scan.http_status},
        ${scan.response_time_ms},
        ${scan.ssl_valid},
        ${scan.ssl_issuer},
        ${scan.ssl_expires_at},
        ${JSON.stringify(scan.summary_json)}::jsonb
      )
      RETURNING
        id, user_id, domain, resolved_ip, overall_score, grade,
        http_status, response_time_ms, ssl_valid, ssl_issuer,
        ssl_expires_at, summary_json, created_at
    `;

    const savedScan = insertedScans[0];

    // 2. Insert child rows in app.scan_checks
    const savedChecks = [];
    for (const check of checks) {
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
          ${check.check_key},
          ${check.title},
          ${check.status},
          ${check.details},
          ${check.recommendation}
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
    console.error("POST /api/scans failed:", {
      code: error?.code ?? "UNKNOWN",
      message: error?.message ?? "Unknown error",
    });
    return NextResponse.json(
      { error: "Could not complete scan. Please try again later." },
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

    const userId = Number(session.sub);
    const isAdmin = session.role === "admin";
    const { searchParams } = new URL(request.url);
    const domainFilter = (searchParams.get("domain") || "").trim().toLowerCase();
    const rawLimit = Number(searchParams.get("limit") || 50);
    const limit = Number.isInteger(rawLimit)
      ? Math.max(1, Math.min(100, rawLimit))
      : 50;

    const sql = getDb();
    let scans;

    if (isAdmin && domainFilter) {
      scans = await sql`
        SELECT
          s.id, s.user_id, u.name AS user_name, s.domain, s.resolved_ip,
          s.overall_score, s.grade, s.http_status, s.response_time_ms,
          s.ssl_valid, s.ssl_issuer, s.ssl_expires_at, s.created_at
        FROM app.scans s
        JOIN app.users u ON u.id = s.user_id
        WHERE s.domain LIKE ${`%${domainFilter}%`}
        ORDER BY s.created_at DESC, s.id DESC
        LIMIT ${limit}
      `;
    } else if (isAdmin) {
      scans = await sql`
        SELECT
          s.id, s.user_id, u.name AS user_name, s.domain, s.resolved_ip,
          s.overall_score, s.grade, s.http_status, s.response_time_ms,
          s.ssl_valid, s.ssl_issuer, s.ssl_expires_at, s.created_at
        FROM app.scans s
        JOIN app.users u ON u.id = s.user_id
        ORDER BY s.created_at DESC, s.id DESC
        LIMIT ${limit}
      `;
    } else if (domainFilter) {
      scans = await sql`
        SELECT
          id, user_id, domain, resolved_ip, overall_score, grade,
          http_status, response_time_ms, ssl_valid, ssl_issuer,
          ssl_expires_at, created_at
        FROM app.scans
        WHERE user_id = ${userId}
          AND domain LIKE ${`%${domainFilter}%`}
        ORDER BY created_at DESC, id DESC
        LIMIT ${limit}
      `;
    } else {
      scans = await sql`
        SELECT
          id, user_id, domain, resolved_ip, overall_score, grade,
          http_status, response_time_ms, ssl_valid, ssl_issuer,
          ssl_expires_at, created_at
        FROM app.scans
        WHERE user_id = ${userId}
        ORDER BY created_at DESC, id DESC
        LIMIT ${limit}
      `;
    }

    return NextResponse.json({ scans }, { status: 200 });
  } catch (error) {
    console.error("GET /api/scans failed:", {
      code: error?.code ?? "UNKNOWN",
      message: error?.message ?? "Unknown error",
    });
    return NextResponse.json(
      { error: "Could not load scan history." },
      { status: 500 }
    );
  }
}
