"use client";

import { useEffect, useState } from "react";
import AppNavbar from "@/components/AppNavbar";
import Footer from "@/components/Footer";
import ScanForm from "@/components/ScanForm";

const CHECK_GROUPS = [
  {
    title: "SSL / TLS Certificate",
    points: "30 pts",
    items: ["HTTPS enabled on port 443", "Trusted certificate check", "Days until expiry"],
  },
  {
    title: "HTTP Security Headers",
    points: "35 pts",
    items: ["HSTS & Content-Security-Policy", "X-Frame-Options & nosniff", "Referrer & Permissions Policy"],
  },
  {
    title: "DNS & Email Safety",
    points: "20 pts",
    items: ["A / AAAA IP records", "Nameserver (NS) redundancy", "SPF & DMARC TXT records"],
  },
  {
    title: "Reliability & Speed",
    points: "15 pts",
    items: ["HTTP reachability status", "HTTP → HTTPS redirect", "Response latency in ms"],
  },
];

export default function ToolPage() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setUser(data.user);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#090D16] text-[#F9FAFB]">
      <AppNavbar user={user} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#1F2937] bg-[#111827] p-6 sm:p-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 text-xs font-medium text-[#10B981]">
            SSRF-Protected Passive Scanner
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#F9FAFB]">
            Scan a Public Domain
          </h1>
          <p className="mt-2 text-sm text-[#9CA3AF] sm:text-base">
            Enter a website domain name to inspect its SSL/TLS certificate, HTTP security
            headers, DNS configuration, and response time.
          </p>

          <div className="mt-6">
            <ScanForm />
          </div>
        </div>

        <section className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {CHECK_GROUPS.map((group) => (
            <div
              key={group.title}
              className="rounded-xl border border-[#1F2937] bg-[#111827] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#F9FAFB]">{group.title}</h2>
                <span className="rounded-md border border-[#06B6D4]/30 bg-[#06B6D4]/10 px-2 py-0.5 font-mono text-xs text-[#22D3EE]">
                  {group.points}
                </span>
              </div>
              <ul className="mt-3 space-y-1.5 text-sm text-[#9CA3AF]">
                {group.items.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  );
}
