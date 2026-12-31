"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tool", label: "Scanner" },
  { href: "/history", label: "History" },
];

export default function AppNavbar({ user }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[#1F2937] bg-[#090D16]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 text-[#F9FAFB] transition-colors hover:text-[#22D3EE]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#06B6D4]/30 bg-[#111827] text-[#06B6D4]">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <circle cx="12" cy="11" r="2.2" />
            </svg>
          </span>
          <span className="hidden text-sm font-semibold tracking-tight sm:inline">
            Security Scanner
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                  active
                    ? "bg-[#06B6D4]/15 text-[#22D3EE] ring-1 ring-[#06B6D4]/30"
                    : "text-[#9CA3AF] hover:bg-[#111827] hover:text-[#F9FAFB]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {user && (
            <span className="hidden items-center gap-2 text-xs text-[#9CA3AF] md:inline-flex">
              <span className="max-w-[120px] truncate text-[#F9FAFB]">{user.name}</span>
              {user.role === "admin" && (
                <span className="rounded-full border border-[#06B6D4]/40 bg-[#06B6D4]/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#22D3EE]">
                  Admin
                </span>
              )}
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-lg border border-[#1F2937] bg-[#111827] px-3 py-1.5 text-xs font-medium text-[#F9FAFB] transition-colors hover:border-red-500/40 hover:text-red-300 disabled:opacity-60 sm:text-sm"
          >
            {loggingOut ? "Leaving..." : "Logout"}
          </button>
        </div>
      </div>
    </header>
  );
}
