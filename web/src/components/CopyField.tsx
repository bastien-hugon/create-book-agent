import { useState } from "react";

interface Props {
  label: string;
  value: string;
  max?: number;
  multiline?: boolean;
  html?: boolean;
}

export function CopyField({ label, value, max, multiline, html }: Props) {
  const [copied, setCopied] = useState(false);
  const len = value.length;
  const overLimit = max != null && len > max;

  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="rounded-lg border border-stone-800 bg-stone-900/50 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 bg-stone-900 border-b border-stone-800">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-stone-200">{label}</span>
          {max != null && (
            <span className={`text-xs ${overLimit ? "text-red-400" : "text-stone-500"}`}>
              {len} / {max}
            </span>
          )}
          {html && <span className="text-xs text-amber-300/70">HTML autorise</span>}
        </div>
        <button
          onClick={copy}
          className="text-xs px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200"
        >
          {copied ? "Copie ✓" : "Copier"}
        </button>
      </div>
      {multiline ? (
        <pre className="text-sm text-stone-200 whitespace-pre-wrap p-3 max-h-80 overflow-auto leading-relaxed">
          {value}
        </pre>
      ) : (
        <div className="text-sm text-stone-200 p-3 break-words">{value}</div>
      )}
    </div>
  );
}
