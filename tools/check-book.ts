/**
 * /check-book — Linter complet pour book.md.
 *
 * Verifie :
 *  - Sommaire vs chapitres reels
 *  - Footprints LLM (em-dash, Title Case FR, phrases bannies, emojis...)
 *  - Accents francais manquants (high-confidence + ambigus)
 *  - Qualite generique (double espaces, sauts de ligne, headings, repetitions...)
 *
 * Usage:
 *   npx tsx tools/check-book.ts path/to/book.md            # rapport humain
 *   npx tsx tools/check-book.ts path/to/book.md --json     # rapport JSON
 *   npx tsx tools/check-book.ts path/to/book.md --only=accents,llm
 *   npx tsx tools/check-book.ts path/to/book.md --no-info  # masque la severite info
 *
 * Exit code:
 *   0 si aucune erreur (warnings + info OK)
 *   1 si au moins une erreur
 */

import fs from "node:fs";
import { detectMissingAccents, type AccentFinding } from "./lib/french-accents.ts";
import { detectAllFootprints, type FootprintFinding } from "./lib/llm-footprints.ts";
import { checkToc, type TocFinding } from "./lib/toc-check.ts";
import { detectAllQuality, type QualityFinding } from "./lib/quality.ts";

type Section = "toc" | "llm" | "accents" | "quality";

interface UnifiedFinding {
  section: Section;
  category: string;
  severity: "error" | "warning" | "info";
  line: number;
  col: number;
  message: string;
  match?: string;
  context?: string;
  suggestion?: string;
  alternatives?: string[];
}

function fromAccent(f: AccentFinding): UnifiedFinding {
  return {
    section: "accents",
    category: f.type,
    severity: f.type === "missing_accent" ? "error" : "info",
    line: f.line,
    col: f.col,
    message: f.suggestion
      ? `Accent manquant : "${f.word}" -> "${f.suggestion}"`
      : `Accent ambigu sur "${f.word}" (à vérifier)`,
    match: f.word,
    context: f.context,
    suggestion: f.suggestion ?? undefined,
    alternatives: f.alternatives,
  };
}

function fromFootprint(f: FootprintFinding): UnifiedFinding {
  return {
    section: "llm",
    category: f.category,
    severity: f.severity,
    line: f.line,
    col: f.col,
    message: f.message,
    match: f.match,
    context: f.context,
  };
}

function fromToc(f: TocFinding): UnifiedFinding {
  return {
    section: "toc",
    category: f.type,
    severity: f.severity,
    line: 0,
    col: 0,
    message: f.message,
  };
}

function fromQuality(f: QualityFinding): UnifiedFinding {
  return {
    section: "quality",
    category: f.category,
    severity: f.severity,
    line: f.line,
    col: f.col,
    message: f.message,
    match: f.match,
    context: f.context,
  };
}

interface RunOptions {
  only?: Set<Section>;
  noInfo?: boolean;
}

export function runCheck(text: string, opts: RunOptions = {}): {
  findings: UnifiedFinding[];
  summary: { errors: number; warnings: number; info: number };
} {
  const all: UnifiedFinding[] = [];
  const want = (s: Section) => !opts.only || opts.only.has(s);

  if (want("toc")) all.push(...checkToc(text).map(fromToc));
  if (want("llm")) all.push(...detectAllFootprints(text).map(fromFootprint));
  if (want("accents")) all.push(...detectMissingAccents(text).map(fromAccent));
  if (want("quality")) all.push(...detectAllQuality(text).map(fromQuality));

  const filtered = opts.noInfo ? all.filter((f) => f.severity !== "info") : all;
  const summary = {
    errors: filtered.filter((f) => f.severity === "error").length,
    warnings: filtered.filter((f) => f.severity === "warning").length,
    info: filtered.filter((f) => f.severity === "info").length,
  };
  return { findings: filtered, summary };
}

function formatHuman(filePath: string, findings: UnifiedFinding[], summary: { errors: number; warnings: number; info: number }): string {
  const lines: string[] = [];
  lines.push(`# check-book — ${filePath}`);
  lines.push("");
  lines.push(
    `Errors: ${summary.errors}    Warnings: ${summary.warnings}    Info: ${summary.info}`,
  );
  lines.push("");

  const groups = new Map<string, UnifiedFinding[]>();
  for (const f of findings) {
    const key = `${f.section}.${f.category}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(f);
  }
  const sortedGroups = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);

  for (const [key, items] of sortedGroups) {
    lines.push(`## ${key} (${items.length})`);
    for (const f of items.slice(0, 12)) {
      const sev = f.severity.padEnd(7);
      const loc = f.line ? `L${f.line}:C${f.col}` : "—";
      const sug = f.suggestion ? `   → ${f.suggestion}` : "";
      lines.push(`  [${sev}] ${loc}  ${f.message}${sug}`);
      if (f.context) lines.push(`            ${f.context}`);
    }
    if (items.length > 12) {
      lines.push(`  … et ${items.length - 12} de plus`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

// ---- CLI ------------------------------------------------------------------

function parseArgs(argv: string[]): { positional: string[]; flags: Record<string, string> } {
  const positional: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      if (eq !== -1) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        const next = argv[i + 1];
        if (next && !next.startsWith("--")) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = "true";
        }
      }
    } else {
      positional.push(a);
    }
  }
  return { positional, flags };
}

const isDirectRun = import.meta.url === `file://${process.argv[1]}`;
if (isDirectRun) {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const filePath = positional[0];
  if (!filePath) {
    console.error("Usage: tsx tools/check-book.ts path/to/book.md [--json] [--only=toc,llm,accents,quality] [--no-info]");
    process.exit(2);
  }
  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    process.exit(2);
  }
  const text = fs.readFileSync(filePath, "utf8");

  const only = flags.only
    ? new Set(flags.only.split(",").map((s) => s.trim()) as Section[])
    : undefined;
  const noInfo = flags["no-info"] === "true";

  const result = runCheck(text, { only, noInfo });

  if (flags.json === "true") {
    console.log(JSON.stringify({ filePath, ...result }, null, 2));
  } else {
    console.log(formatHuman(filePath, result.findings, result.summary));
  }

  process.exit(result.summary.errors > 0 ? 1 : 0);
}
