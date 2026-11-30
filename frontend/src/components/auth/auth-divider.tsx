/** "эсвэл" тусгаарлагч — Google товч ба и-мэйлийн формын хооронд */
export function AuthDivider({ label = "эсвэл" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3" role="separator" aria-label={label}>
      <span className="h-0.5 flex-1 rounded-full bg-ink-700" aria-hidden />
      <span className="text-xs font-bold uppercase tracking-widest text-mist-400">{label}</span>
      <span className="h-0.5 flex-1 rounded-full bg-ink-700" aria-hidden />
    </div>
  );
}
