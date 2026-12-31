import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(request) {
  try {
    const session = await getSession(request);
    if (!session || !session.sub) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const userId = Number(session.sub);
    const isAdmin = session.role === "admin";
    const sql = getDb();

    const summaryRows = isAdmin
      ? await sql`
          SELECT
            COUNT(*)::int AS total_scans,
            COUNT(DISTINCT domain)::int AS unique_domains,
            COALESCE(ROUND(AVG(overall_score))::int, 0) AS avg_score,
            COALESCE(ROUND(AVG(response_time_ms))::int, 0) AS avg_latency_ms
          FROM app.scans
        `
      : await sql`
          SELECT
            COUNT(*)::int AS total_scans,
            COUNT(DISTINCT domain)::int AS unique_domains,
            COALESCE(ROUND(AVG(overall_score))::int, 0) AS avg_score,
            COALESCE(ROUND(AVG(response_time_ms))::int, 0) AS avg_latency_ms
          FROM app.scans
          WHERE user_id = ${userId}
        `;

    const trendRows = isAdmin
      ? await sql`
          SELECT id, domain, overall_score, grade, response_time_ms, created_at
          FROM app.scans
          ORDER BY created_at DESC, id DESC
          LIMIT 12
        `
      : await sql`
          SELECT id, domain, overall_score, grade, response_time_ms, created_at
          FROM app.scans
          WHERE user_id = ${userId}
          ORDER BY created_at DESC, id DESC
          LIMIT 12
        `;

    const domainRows = isAdmin
      ? await sql`
          SELECT DISTINCT ON (domain)
            domain, overall_score, grade, created_at
          FROM app.scans
          ORDER BY domain, created_at DESC, id DESC
        `
      : await sql`
          SELECT DISTINCT ON (domain)
            domain, overall_score, grade, created_at
          FROM app.scans
          WHERE user_id = ${userId}
          ORDER BY domain, created_at DESC, id DESC
        `;

    const statusRows = isAdmin
      ? await sql`
          SELECT c.status, COUNT(*)::int AS count
          FROM app.scan_checks c
          JOIN app.scans s ON s.id = c.scan_id
          GROUP BY c.status
        `
      : await sql`
          SELECT c.status, COUNT(*)::int AS count
          FROM app.scan_checks c
          JOIN app.scans s ON s.id = c.scan_id
          WHERE s.user_id = ${userId}
          GROUP BY c.status
        `;

    const statusCounts = { pass: 0, warn: 0, fail: 0 };
    for (const row of statusRows) {
      if (row.status in statusCounts) {
        statusCounts[row.status] = row.count;
      }
    }

    return NextResponse.json(
      {
        summary: summaryRows[0] || {
          total_scans: 0,
          unique_domains: 0,
          avg_score: 0,
          avg_latency_ms: 0,
        },
        trend: [...trendRows].reverse(),
        domains: domainRows.slice(0, 8),
        recentScans: trendRows.slice(0, 5),
        statusCounts,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/dashboard/stats failed:", {
      code: error?.code ?? "UNKNOWN",
      message: error?.message ?? "Unknown error",
    });
    return NextResponse.json(
      { error: "Could not load dashboard statistics." },
      { status: 500 }
    );
  }
}
