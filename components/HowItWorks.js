const steps = [
  {
    number: "01",
    title: "Input",
    description: "Enter any public domain name like example.com to queue a scan.",
    status: "Public Domain",
    tone: "cyan",
  },
  {
    number: "02",
    title: "Check",
    description: "Run safe, passive browser-level checks for SSL, headers, DNS, and latency.",
    status: "Read-Only",
    tone: "safe",
  },
  {
    number: "03",
    title: "Result",
    description: "View interactive ApexCharts visuals, a 0–100 grade, and actionable fixes.",
    status: "Instant Report",
    tone: "warn",
  },
];

const toneStyles = {
  cyan: "text-[#06B6D4] border-[#06B6D4]/30 bg-[#06B6D4]/10",
  safe: "text-[#10B981] border-[#10B981]/30 bg-[#10B981]/10",
  warn: "text-[#F59E0B] border-[#F59E0B]/30 bg-[#F59E0B]/10",
};

export default function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
    >
      <div className="mb-10 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#06B6D4]">
          Simple Workflow
        </p>
        <h2
          id="how-it-works-heading"
          className="mt-2 text-2xl font-bold tracking-tight text-[#F9FAFB] sm:text-3xl"
        >
          How It Works
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-[#9CA3AF] sm:text-base">
          Go from a bare domain name to a clear security report in three safe steps.
        </p>
      </div>

      <ol className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:gap-3">
        {steps.map((step, index) => (
          <li key={step.number} className="contents">
            <div className="flex flex-col rounded-xl border border-[#1F2937] bg-[#111827] p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#06B6D4]">
                  STEP {step.number}
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${toneStyles[step.tone]}`}
                >
                  {step.status}
                </span>
              </div>
              <h3 className="mt-4 text-xl font-semibold text-[#F9FAFB]">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#9CA3AF]">{step.description}</p>
            </div>

            {index < steps.length - 1 && (
              <div
                className="flex items-center justify-center py-1 text-[#06B6D4]/70 md:py-0"
                aria-hidden="true"
              >
                <svg
                  className="h-5 w-5 rotate-90 md:rotate-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
