import Link from "next/link";
import Navbar from "@/components/Navbar";
import FeatureCard from "@/components/FeatureCard";
import HowItWorks from "@/components/HowItWorks";
import Footer from "@/components/Footer";

const features = [
  {
    title: "SSL/TLS & Security Headers",
    badge: "HTTPS Safe",
    badgeTone: "safe",
    description:
      "Check HTTPS expiry, certificate issuer, HSTS, CSP, and X-Frame-Options to spot missing browser protections quickly.",
    tags: ["SSL/TLS", "HSTS", "CSP", "X-Frame-Options"],
    icon: (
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
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
    ),
  },
  {
    title: "DNS & Mail Configuration",
    badge: "Passive Check",
    badgeTone: "safe",
    description:
      "Inspect A/AAAA, MX, NS, SPF, and DMARC records to verify domain routing and email spoofing defenses.",
    tags: ["A/AAAA", "MX", "NS", "SPF / DMARC"],
    icon: (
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
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8M3.6 15h16.8" />
        <path d="M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18" />
      </svg>
    ),
  },
  {
    title: "Response Time & Safety Score",
    badge: "Actionable Tips",
    badgeTone: "warn",
    description:
      "Get a 0–100 letter grade, latency metrics, and plain-English fix tips explaining how to resolve weak configurations.",
    tags: ["0–100 Score", "Latency ms", "Grade A+–F"],
    icon: (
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
        <path d="M12 14l4-4" />
        <path d="M3.34 19a10 10 0 1 1 17.32 0" />
        <path d="M12 6v2" />
      </svg>
    ),
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-[#090D16] text-[#F9FAFB]">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-[#1F2937]">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(6,182,212,0.16),transparent_70%)]"
            aria-hidden="true"
          />
          <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-20 text-center sm:px-6 sm:py-28 lg:px-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1 text-xs font-medium text-[#10B981]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
              100% Passive &amp; Non-Intrusive Scanning
            </span>

            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-[#F9FAFB] sm:text-5xl lg:text-6xl">
              Inspect Any Website&apos;s Security &amp; Reliability in Seconds
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-7 text-[#9CA3AF] sm:text-lg">
              Run passive safety checks for SSL, HTTP security headers, DNS, and uptime without
              intrusive scanning.
            </p>

            <div className="mt-9 flex flex-col items-center gap-4 sm:flex-row">
              <Link
                href="/tool"
                className="inline-flex min-w-[168px] items-center justify-center gap-2 rounded-lg bg-[#06B6D4] px-7 py-3.5 text-sm font-semibold text-[#090D16] shadow-[0_0_24px_rgba(6,182,212,0.3)] transition-all hover:bg-[#22D3EE] hover:shadow-[0_0_32px_rgba(34,211,238,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]"
              >
                Start
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#9CA3AF]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
                No CLI tools required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#06B6D4]" aria-hidden="true" />
                Instant 0–100 safety grade
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" aria-hidden="true" />
                Plain-English fix tips
              </span>
            </div>
          </div>
        </section>

        {/* Three Feature Cards */}
        <section
          aria-labelledby="features-heading"
          className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#06B6D4]">
              Core Capabilities
            </p>
            <h2
              id="features-heading"
              className="mt-2 text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl"
            >
              Everything You Need for a Quick Security Check
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <FeatureCard key={feature.title} {...feature} />
            ))}
          </div>
        </section>

        {/* How It Works Flow */}
        <div className="border-t border-[#1F2937] bg-[#090D16]">
          <HowItWorks />
        </div>
      </main>

      <Footer />
    </div>
  );
}
