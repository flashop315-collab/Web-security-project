"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppNavbar from "@/components/AppNavbar";
import Footer from "@/components/Footer";
import ScanForm from "@/components/ScanForm";
import { GradeBadge } from "@/components/StatusBadge";
import ScoreTrendChart from "@/components/charts/ScoreTrendChart";
import DomainComparisonBar from "@/components/charts/DomainComparisonBar";
import ChecksDonut from "@/components/charts/ChecksDonut";

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [meRes, statsRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/dashboard/stats"),
        ]);

        if (meRes.ok) {
          const meData = await meRes.json();
          if (active) setUser(meData.user);
        }

        if (!statsRes.ok) {
          const errData = await statsRes.json().catch(() => ({}));
          if (active) setError(errData.error || "Could not load dashboard stats.");
          return;
        }

        const statsData = await statsRes.json();
        if (active) setStats(statsData);
      } catch {
        if (active) setError("Network error while loading dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const summary = stats?.summary || {
    total_scans: 0,
    unique_domains: 0,
    avg_score: 0,
    avg_latency_ms: 0,
  };
  const statusCounts = stats?.statusCounts || { pass: 0, warn: 0, fail: 0 };

  return (
    <div className="flex min-h-screen flex-col bg-[#090D16] text-[#F9FAFB]">
      <AppNavbar user={user} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl">
              Security Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              {user?.role === "admin"
                ? "Admin view: showing security scores across all users' scans."
                : "Track your scanned domains, safety scores, and reliability trends."}
            </p>
          </div>
          <Link
            href="/history"
            className="text-sm font-medium text-[#06B6D4] transition-colors hover:text-[#22D3EE]"
          >
            View full history →
          </Link>
        </div>

        {/* Quick Scan Bar */}
        <section className="mt-6 rounded-2xl border border-[#1F2937] bg-[#111827] p-5 sm:p-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[#06B6D4]">
            Quick Scan
          </h2>
          <ScanForm compact />
        </section>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        {/* KPI Cards */}
        <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
            <p className="text-xs font-medium text-[#9CA3AF]">Total Scans</p>
            <p className="mt-2 text-3xl font-bold text-[#F9FAFB]">
              {loading ? "—" : summary.total_scans}
            </p>
          </div>
          <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
            <p className="text-xs font-medium text-[#9CA3AF]">Average Score</p>
            <p className="mt-2 text-3xl font-bold text-[#06B6D4]">
              {loading ? "—" : `${summary.avg_score}/100`}
            </p>
          </div>
          <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
            <p className="text-xs font-medium text-[#9CA3AF]">Domains Tracked</p>
            <p className="mt-2 text-3xl font-bold text-[#10B981]">
              {loading ? "—" : summary.unique_domains}
            </p>
          </div>
          <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
            <p className="text-xs font-medium text-[#9CA3AF]">Avg Latency</p>
            <p className="mt-2 text-3xl font-bold text-[#F59E0B]">
              {loading ? "—" : `${summary.avg_latency_ms} ms`}
            </p>
          </div>
        </section>

        {/* Charts */}
        {!loading && summary.total_scans === 0 ? (
          <section className="mt-8 rounded-2xl border border-dashed border-[#1F2937] bg-[#111827]/60 p-10 text-center">
            <h2 className="text-lg font-semibold text-[#F9FAFB]">No scans yet</h2>
            <p className="mt-2 text-sm text-[#9CA3AF]">
              Enter a public domain like <span className="font-mono text-[#22D3EE]">example.com</span> above
              to generate your first report and unlock interactive ApexCharts visuals.
            </p>
          </section>
        ) : (
          <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5 lg:col-span-2">
              <h2 className="mb-3 text-base font-semibold text-[#F9FAFB]">
                Score Trend (Recent Scans)
              </h2>
              <ScoreTrendChart items={stats?.trend || []} />
            </div>

            <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
              <h2 className="mb-3 text-base font-semibold text-[#F9FAFB]">
                Checks Breakdown
              </h2>
              <ChecksDonut
                pass={statusCounts.pass}
                warn={statusCounts.warn}
                fail={statusCounts.fail}
              />
            </div>

            <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5 lg:col-span-2">
              <h2 className="mb-3 text-base font-semibold text-[#F9FAFB]">
                Latest Score by Domain
              </h2>
              <DomainComparisonBar domains={stats?.domains || []} />
            </div>

            <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
              <h2 className="mb-3 text-base font-semibold text-[#F9FAFB]">
                Recent Scans
              </h2>
              <ul className="divide-y divide-[#1F2937]">
                {(stats?.recentScans || []).map((scan) => (
                  <li key={scan.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <Link
                        href={`/scans/${scan.id}`}
                        className="block truncate text-sm font-medium text-[#F9FAFB] hover:text-[#22D3EE]"
                      >
                        {scan.domain}
                      </Link>
                      <p className="text-xs text-[#9CA3AF]">
                        {new Date(scan.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#9CA3AF]">
                        {scan.overall_score}
                      </span>
                      <GradeBadge grade={scan.grade} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
