import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

function parseScanId(rawId) {
  const num = Number(rawId);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

export async function GET(request, context) {
  try {
    const session = await getSession(request);
    if (!session || !session.sub) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const scanId = parseScanId(id);
    if (!scanId) {
      return NextResponse.json({ error: "Invalid scan ID." }, { status: 400 });
    }

    const userId = Number(session.sub);
    const isAdmin = session.role === "admin";
    const sql = getDb();

    const scans = isAdmin
      ? await sql`
          SELECT
            s.id, s.user_id, u.name AS user_name, s.domain, s.resolved_ip,
            s.overall_score, s.grade, s.http_status, s.response_time_ms,
            s.ssl_valid, s.ssl_issuer, s.ssl_expires_at, s.summary_json,
            s.created_at
          FROM app.scans s
          JOIN app.users u ON u.id = s.user_id
          WHERE s.id = ${scanId}
          LIMIT 1
        `
      : await sql`
          SELECT
            id, user_id, domain, resolved_ip, overall_score, grade,
            http_status, response_time_ms, ssl_valid, ssl_issuer,
            ssl_expires_at, summary_json, created_at
          FROM app.scans
          WHERE id = ${scanId} AND user_id = ${userId}
          LIMIT 1
        `;

    const scan = scans[0];
    if (!scan) {
      return NextResponse.json({ error: "Scan report not found." }, { status: 404 });
    }

    const checks = await sql`
      SELECT
        id, scan_id, category, check_key, title,
        status, details, recommendation, created_at
      FROM app.scan_checks
      WHERE scan_id = ${scanId}
      ORDER BY category, id
    `;

    return NextResponse.json(
      {
        scan,
        checks,
        canDelete: Number(scan.user_id) === userId,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/scans/[id] failed:", {
      code: error?.code ?? "UNKNOWN",
      message: error?.message ?? "Unknown error",
    });
    return NextResponse.json(
      { error: "Could not load scan report." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  try {
    const session = await getSession(request);
    if (!session || !session.sub) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const scanId = parseScanId(id);
    if (!scanId) {
      return NextResponse.json({ error: "Invalid scan ID." }, { status: 400 });
    }

    const userId = Number(session.sub);
    const sql = getDb();

    // Only the owner may delete their scan (admin is view-only per docs/DATABASE.md)
    const deleted = await sql`
      DELETE FROM app.scans
      WHERE id = ${scanId} AND user_id = ${userId}
      RETURNING id
    `;

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: "Scan not found or you do not have permission to delete it." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "Scan deleted successfully.", id: deleted[0].id },
      { status: 200 }
    );
  } catch (error) {
    console.error("DELETE /api/scans/[id] failed:", {
      code: error?.code ?? "UNKNOWN",
      message: error?.message ?? "Unknown error",
    });
    return NextResponse.json(
      { error: "Could not delete scan." },
      { status: 500 }
    );
  }
}
