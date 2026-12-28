export default function Footer() {
  return (
    <footer className="mt-auto border-t border-[#1F2937] bg-[#090D16]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-center text-sm text-[#9CA3AF] sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <p>
          Built by <span className="font-medium text-[#F9FAFB]">Tech Giants</span>
        </p>
        <p className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#10B981]" aria-hidden="true" />
          <span className="font-medium text-[#F9FAFB]">AZDeploy Academy</span>
        </p>
      </div>
    </footer>
  );
}
