"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppNavbar from "@/components/AppNavbar";
import Footer from "@/components/Footer";
import { GradeBadge } from "@/components/StatusBadge";

export default function HistoryPage() {
  const [user, setUser] = useState(null);
  const [scans, setScans] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [meRes, scansRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/scans"),
        ]);

        if (meRes.ok) {
          const meData = await meRes.json();
          if (active) setUser(meData.user);
        }

        if (!scansRes.ok) {
          const errData = await scansRes.json().catch(() => ({}));
          if (active) setError(errData.error || "Could not load scan history.");
          return;
        }

        const data = await scansRes.json();
        if (active) setScans(data.scans || []);
      } catch {
        if (active) setError("Network error while loading scan history.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleDelete(scanId) {
    if (!window.confirm("Permanently delete this scan report?")) return;
    setDeletingId(scanId);
    setError("");
    try {
      const res = await fetch(`/api/scans/${scanId}`, { method: "DELETE" });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setError(errData.error || "Could not delete scan.");
        return;
      }
      setScans((prev) => prev.filter((s) => s.id !== scanId));
    } catch {
      setError("Network error while deleting scan.");
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = scans.filter((scan) =>
    scan.domain.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#090D16] text-[#F9FAFB]">
      <AppNavbar user={user} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl">
              Scan History
            </h1>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Browse past domain scans, open detailed reports, or delete your old records.
            </p>
          </div>
          <Link
            href="/tool"
            className="inline-flex items-center justify-center rounded-lg bg-[#06B6D4] px-4 py-2.5 text-sm font-semibold text-[#090D16] transition-colors hover:bg-[#22D3EE]"
          >
            + New Scan
          </Link>
        </div>

        <div className="mt-6">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by domain (e.g., example.com)"
            aria-label="Filter scan history by domain"
            className="w-full max-w-md rounded-lg border border-[#1F2937] bg-[#111827] px-4 py-2.5 text-sm text-[#F9FAFB] placeholder-[#6B7280] outline-none transition-colors focus:border-[#06B6D4] focus:ring-2 focus:ring-[#06B6D4]/30"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        <div className="mt-6 overflow-x-auto rounded-xl border border-[#1F2937] bg-[#111827]">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#1F2937] text-xs uppercase tracking-wider text-[#9CA3AF]">
                <th className="px-5 py-3.5 font-medium">Domain</th>
                {user?.role === "admin" && (
                  <th className="px-5 py-3.5 font-medium">Scanned By</th>
                )}
                <th className="px-5 py-3.5 font-medium">Score</th>
                <th className="px-5 py-3.5 font-medium">Grade</th>
                <th className="px-5 py-3.5 font-medium">Latency</th>
                <th className="px-5 py-3.5 font-medium">Date</th>
                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2937]">
              {loading ? (
                <tr>
                  <td
                    colSpan={user?.role === "admin" ? 7 : 6}
                    className="px-5 py-10 text-center text-[#9CA3AF]"
                  >
                    Loading scan history...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={user?.role === "admin" ? 7 : 6}
                    className="px-5 py-10 text-center text-[#9CA3AF]"
                  >
                    No matching scans found.
                  </td>
                </tr>
              ) : (
                filtered.map((scan) => {
                  const isOwner = user && Number(scan.user_id) === Number(user.id);
                  return (
                    <tr key={scan.id} className="transition-colors hover:bg-[#090D16]/50">
                      <td className="px-5 py-4 font-medium text-[#F9FAFB]">
                        <Link
                          href={`/scans/${scan.id}`}
                          className="hover:text-[#22D3EE]"
                        >
                          {scan.domain}
                        </Link>
                      </td>
                      {user?.role === "admin" && (
                        <td className="px-5 py-4 text-[#9CA3AF]">
                          {scan.user_name || "—"}
                        </td>
                      )}
                      <td className="px-5 py-4 font-mono text-[#F9FAFB]">
                        {scan.overall_score}/100
                      </td>
                      <td className="px-5 py-4">
                        <GradeBadge grade={scan.grade} />
                      </td>
                      <td className="px-5 py-4 font-mono text-[#9CA3AF]">
                        {scan.response_time_ms != null ? `${scan.response_time_ms} ms` : "—"}
                      </td>
                      <td className="px-5 py-4 text-[#9CA3AF]">
                        {new Date(scan.created_at).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-3">
                          <Link
                            href={`/scans/${scan.id}`}
                            className="text-xs font-medium text-[#06B6D4] hover:text-[#22D3EE]"
                          >
                            View Report
                          </Link>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => handleDelete(scan.id)}
                              disabled={deletingId === scan.id}
                              className="text-xs font-medium text-red-400 hover:text-red-300 disabled:opacity-50"
                            >
                              {deletingId === scan.id ? "Deleting..." : "Delete"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </main>

      <Footer />
    </div>
  );
}
