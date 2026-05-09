export function StatusBadge({ status }: { status?: string }) {
  const map: Record<string, string> = {
    draft: "bg-stone-700 text-stone-300",
    writing: "bg-amber-900/60 text-amber-200",
    ready: "bg-emerald-900/60 text-emerald-200",
    published: "bg-sky-900/60 text-sky-200",
  };
  const cls = map[status ?? ""] ?? "bg-stone-700 text-stone-300";
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs uppercase tracking-wide ${cls}`}>
      {status ?? "unknown"}
    </span>
  );
}

export function ChipList({ items, color = "amber" }: { items: string[]; color?: "amber" | "stone" | "emerald" }) {
  if (!items?.length) return null;
  const colorMap = {
    amber: "bg-amber-950/50 text-amber-200 border-amber-900",
    stone: "bg-stone-800 text-stone-300 border-stone-700",
    emerald: "bg-emerald-950/50 text-emerald-200 border-emerald-900",
  } as const;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item, i) => (
        <span key={i} className={`px-2 py-0.5 rounded-md text-xs border ${colorMap[color]}`}>
          {item}
        </span>
      ))}
    </div>
  );
}
