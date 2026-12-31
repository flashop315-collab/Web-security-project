export function StatusBadge({ status }) {
  const styles = {
    pass: "border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]",
    warn: "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]",
    fail: "border-red-500/30 bg-red-500/10 text-red-400",
  };

  const labels = {
    pass: "Pass",
    warn: "Warning",
    fail: "Fail",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        styles[status] || styles.warn
      }`}
    >
      {labels[status] || status}
    </span>
  );
}

export function GradeBadge({ grade }) {
  const tone =
    grade === "A+" || grade === "A"
      ? "border-[#10B981]/40 bg-[#10B981]/15 text-[#10B981]"
      : grade === "B" || grade === "C"
        ? "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]"
        : "border-red-500/40 bg-red-500/15 text-red-400";

  return (
    <span
      className={`inline-flex min-w-[2.25rem] items-center justify-center rounded-md border px-2 py-0.5 font-mono text-xs font-bold ${tone}`}
    >
      {grade}
    </span>
  );
}
