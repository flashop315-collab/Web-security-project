import Link from "next/link";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-[#1F2937] bg-[#090D16]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-3 text-[#F9FAFB] transition-colors hover:text-[#22D3EE]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#06B6D4]/30 bg-[#111827] text-[#06B6D4] shadow-[0_0_16px_rgba(6,182,212,0.18)] transition-colors group-hover:border-[#22D3EE]/50 group-hover:text-[#22D3EE]">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <circle cx="12" cy="11" r="2.2" />
              <path d="M8.8 11a3.2 3.2 0 0 1 6.4 0" />
            </svg>
          </span>
          <span className="text-sm font-semibold tracking-tight sm:text-base">
            Web Security &amp; Reliability Scanner
          </span>
        </Link>

        <Link
          href="/login"
          className="inline-flex items-center justify-center rounded-lg border border-[#1F2937] bg-[#111827] px-4 py-2 text-sm font-medium text-[#F9FAFB] transition-colors hover:border-[#06B6D4]/60 hover:text-[#22D3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
        >
          Login
        </Link>
      </div>
    </header>
  );
}
