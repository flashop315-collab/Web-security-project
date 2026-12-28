export default function FeatureCard({ icon, badge, badgeTone = "safe", title, description, tags = [] }) {
  const badgeClasses =
    badgeTone === "warn"
      ? "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]"
      : "border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]";

  return (
    <article className="group flex h-full flex-col rounded-xl border border-[#1F2937] bg-[#111827] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#06B6D4]/50 hover:shadow-[0_12px_32px_rgba(6,182,212,0.08)]">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#06B6D4]/25 bg-[#090D16] text-[#06B6D4] transition-colors group-hover:border-[#22D3EE]/50 group-hover:text-[#22D3EE]">
          {icon}
        </div>
        {badge && (
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClasses}`}
          >
            {badge}
          </span>
        )}
      </div>

      <h3 className="text-lg font-semibold text-[#F9FAFB]">{title}</h3>
      <p className="mt-2.5 flex-1 text-sm leading-6 text-[#9CA3AF]">{description}</p>

      {tags.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2 border-t border-[#1F2937] pt-4">
          {tags.map((tag) => (
            <li
              key={tag}
              className="rounded-md border border-[#1F2937] bg-[#090D16] px-2 py-1 font-mono text-xs text-[#9CA3AF]"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
