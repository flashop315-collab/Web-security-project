"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ScanForm({ initialDomain = "", compact = false, onScanComplete }) {
  const router = useRouter();
  const [domain, setDomain] = useState(initialDomain);
  const [error, setError] = useState("");
  const [isScanning, setIsScanning] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmed = domain.trim();
    if (!trimmed) {
      setError("Please enter a public domain name (for example, example.com).");
      return;
    }

    setIsScanning(true);
    try {
      const response = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: trimmed }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not run scan. Please try again.");
        return;
      }

      if (onScanComplete) {
        onScanComplete(data);
      } else if (data.scan?.id) {
        router.push(`/scans/${data.scan.id}`);
      }
    } catch {
      setError("Network error while running the scan. Please try again.");
    } finally {
      setIsScanning(false);
    }
  }

  return (
    <div className="w-full">
      <form
        onSubmit={handleSubmit}
        className={`flex flex-col gap-3 sm:flex-row ${compact ? "" : "mt-2"}`}
      >
        <input
          type="text"
          value={domain}
          onChange={(e) => {
            setDomain(e.target.value);
            setError("");
          }}
          placeholder="Enter a public domain (e.g., example.com)"
          aria-label="Website domain name"
          disabled={isScanning}
          className="flex-1 rounded-lg border border-[#1F2937] bg-[#090D16] px-4 py-3 text-sm text-[#F9FAFB] placeholder-[#6B7280] outline-none transition-colors focus:border-[#06B6D4] focus:ring-2 focus:ring-[#06B6D4]/30 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isScanning}
          className="inline-flex min-w-[140px] items-center justify-center gap-2 rounded-lg bg-[#06B6D4] px-6 py-3 text-sm font-semibold text-[#090D16] shadow-[0_0_20px_rgba(6,182,212,0.25)] transition-all hover:bg-[#22D3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isScanning ? (
            <>
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-[#090D16] border-t-transparent"
                aria-hidden="true"
              />
              Scanning...
            </>
          ) : (
            "Scan Now"
          )}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {!compact && (
        <p className="mt-3 text-xs text-[#9CA3AF]">
          Only scan domains you own or have permission to inspect. This tool runs passive,
          non-intrusive checks and blocks private/local IP addresses.
        </p>
      )}
    </div>
  );
}
