"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import AppNavbar from "@/components/AppNavbar";
import Footer from "@/components/Footer";
import { GradeBadge, StatusBadge } from "@/components/StatusBadge";
import ScoreGauge from "@/components/charts/ScoreGauge";
import ChecksDonut from "@/components/charts/ChecksDonut";

const CATEGORY_LABELS = {
  ssl: "SSL / TLS Certificate",
  headers: "HTTP Security Headers",
  dns: "DNS Configuration",
  reliability: "Reliability & Speed",
};

function ScanReportContent() {
  const { id } = useParams();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rescanning, setRescanning] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [meRes, reportRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch(`/api/scans/${id}`),
        ]);

        if (meRes.ok) {
          const meData = await meRes.json();
          if (active) setUser(meData.user);
        }

        if (!reportRes.ok) {
          const errData = await reportRes.json().catch(() => ({}));
          if (active) setError(errData.error || "Scan report not found.");
          return;
        }

        const data = await reportRes.json();
        if (active) setReport(data);
      } catch {
        if (active) setError("Network error while loading report.");
      } finally {
        if (active) setLoading(false);
      }
    }

    if (id) load();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleRescan() {
    if (!report?.scan?.domain) return;
    setRescanning(true);
    setError("");
    try {
      const res = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: report.scan.domain }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not re-scan domain.");
        return;
      }
      if (data.scan?.id) {
        router.push(`/scans/${data.scan.id}`);
      }
    } catch {
      setError("Network error while re-scanning.");
    } finally {
      setRescanning(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Permanently delete this scan report?")) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/scans/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setError(errData.error || "Could not delete scan.");
        return;
      }
      router.push("/history");
    } catch {
      setError("Network error while deleting scan.");
    } finally {
      setDeleting(false);
    }
  }

  const scan = report?.scan;
  const checks = report?.checks || [];
  const counts = checks.reduce(
    (acc, c) => {
      if (c.status in acc) acc[c.status] += 1;
      return acc;
    },
    { pass: 0, warn: 0, fail: 0 }
  );

  const grouped = checks.reduce((acc, c) => {
    if (!acc[c.category]) acc[c.category] = [];
    acc[c.category].push(c);
    return acc;
  }, {});

  const fixItems = checks
    .filter((c) => c.status !== "pass" && c.recommendation)
    .sort((a, b) => (a.status === "fail" ? -1 : b.status === "fail" ? 1 : 0));

  return (
    <div className="flex min-h-screen flex-col bg-[#090D16] text-[#F9FAFB]">
      <AppNavbar user={user} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/history"
            className="text-sm font-medium text-[#06B6D4] hover:text-[#22D3EE]"
          >
            ← Back to Scan History
          </Link>
        </div>

        {loading && (
          <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-12 text-center text-sm text-[#9CA3AF]">
            Loading scan report...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        {!loading && scan && (
          <>
            {/* Header Summary */}
            <section className="flex flex-col gap-4 rounded-2xl border border-[#1F2937] bg-[#111827] p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold text-[#F9FAFB] sm:text-3xl">
                    {scan.domain}
                  </h1>
                  <GradeBadge grade={scan.grade} />
                </div>
                <p className="mt-2 text-xs text-[#9CA3AF] sm:text-sm">
                  Scanned {new Date(scan.created_at).toLocaleString()}
                  {scan.resolved_ip ? ` · IP ${scan.resolved_ip}` : ""}
                  {scan.http_status ? ` · HTTP ${scan.http_status}` : ""}
                  {scan.response_time_ms != null ? ` · ${scan.response_time_ms} ms` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleRescan}
                  disabled={rescanning}
                  className="rounded-lg bg-[#06B6D4] px-4 py-2 text-sm font-semibold text-[#090D16] transition-colors hover:bg-[#22D3EE] disabled:opacity-60"
                >
                  {rescanning ? "Scanning..." : "Re-scan"}
                </button>
                {report.canDelete && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/20 disabled:opacity-60"
                  >
                    {deleting ? "Deleting..." : "Delete"}
                  </button>
                )}
              </div>
            </section>

            {/* ApexCharts Row */}
            <section className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-6">
                <h2 className="mb-2 text-base font-semibold text-[#F9FAFB]">
                  Overall Safety Score
                </h2>
                <ScoreGauge score={scan.overall_score} grade={scan.grade} />
              </div>

              <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-6">
                <h2 className="mb-2 text-base font-semibold text-[#F9FAFB]">
                  Passed vs. Warning vs. Failed
                </h2>
                <ChecksDonut pass={counts.pass} warn={counts.warn} fail={counts.fail} />
              </div>
            </section>

            {/* Categorized Breakdown */}
            <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {Object.keys(CATEGORY_LABELS).map((category) => {
                const items = grouped[category] || [];
                if (items.length === 0) return null;
                return (
                  <div
                    key={category}
                    className="rounded-xl border border-[#1F2937] bg-[#111827] p-6"
                  >
                    <h2 className="mb-4 text-lg font-semibold text-[#F9FAFB]">
                      {CATEGORY_LABELS[category]}
                    </h2>
                    <ul className="divide-y divide-[#1F2937]">
                      {items.map((check) => (
                        <li key={check.id} className="py-3 first:pt-0 last:pb-0">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-medium text-[#F9FAFB]">
                                {check.title}
                              </p>
                              <p className="mt-1 text-xs leading-5 text-[#9CA3AF]">
                                {check.details}
                              </p>
                            </div>
                            <StatusBadge status={check.status} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </section>

            {/* Actionable Fix Recommendations */}
            <section className="mt-8 rounded-2xl border border-[#1F2937] bg-[#111827] p-6">
              <h2 className="text-lg font-semibold text-[#F9FAFB]">
                How to Fix Issues
              </h2>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Simple English tips to improve your score, grouped by priority.
              </p>

              {fixItems.length === 0 ? (
                <div className="mt-4 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-3 text-sm text-[#10B981]">
                  Great job! All checked items passed with no fixes needed.
                </div>
              ) : (
                <ul className="mt-4 space-y-3">
                  {fixItems.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-[#1F2937] bg-[#090D16] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#F9FAFB]">
                          {item.title}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            item.status === "fail"
                              ? "border-red-500/30 bg-red-500/10 text-red-400"
                              : "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]"
                          }`}
                        >
                          {item.status === "fail" ? "High Priority" : "Medium Priority"}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-[#9CA3AF]">
                        {item.recommendation}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function ScanReportPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#090D16] text-sm text-[#9CA3AF]">
          Loading scan report...
        </div>
      }
    >
      <ScanReportContent />
    </Suspense>
  );
}
