/**
 * Compare the TOC (Sommaire / Table des matières) section with the actual
 * chapter headings in book.md.
 *
 * Detection heuristics:
 *  1. Look for a heading "## Sommaire" / "## Table des matieres" / "## Table des matières"
 *     (case-insensitive, accent-insensitive).
 *  2. Read the lines between that heading and the next heading: capture every
 *     ordered or unordered list item.
 *  3. Find every "## Chapitre N..." heading further in the document. Fallback:
 *     any "## " heading after the TOC that is NOT "Introduction", "Conclusion",
 *     "Annexe...", "Bibliographie", "À propos", "Remerciements".
 *  4. Compare normalized titles (lowercased, ASCII-stripped, punctuation light).
 */

export interface TocFinding {
  type: "toc_missing_in_body" | "toc_extra_in_body" | "toc_order_mismatch" | "toc_not_found" | "toc_chapter_mismatch";
  severity: "error" | "warning";
  message: string;
  expected?: string;
  actual?: string;
  index?: number;
}

const FRONTMATTER_HEADINGS = new Set([
  "introduction",
  "preambule",
  "preface",
  "avant-propos",
]);
const BACKMATTER_HEADINGS = new Set([
  "conclusion",
  "epilogue",
  "annexe",
  "annexes",
  "bibliographie",
  "remerciements",
  "a propos",
  "a propos de l auteur",
  "lexique",
  "glossaire",
  "ressources",
]);
const TOC_HEADINGS = new Set([
  "sommaire",
  "table des matieres",
  "table",
]);

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface Heading { level: number; text: string; line: number; }

function parseHeadings(text: string): Heading[] {
  const lines = text.split(/\r?\n/);
  const out: Heading[] = [];
  let inFence = false;
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (line.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (m) {
      out.push({ level: m[1].length, text: m[2].trim(), line: li + 1 });
    }
  }
  return out;
}

interface TocItem { raw: string; title: string; line: number; }

function parseTocItems(text: string, headings: Heading[]): { items: TocItem[]; tocLine: number | null } {
  const tocIdx = headings.findIndex((h) => TOC_HEADINGS.has(normalize(h.text)));
  if (tocIdx === -1) return { items: [], tocLine: null };
  const tocStart = headings[tocIdx].line;
  const nextHeading = headings[tocIdx + 1];
  const tocEnd = nextHeading ? nextHeading.line - 1 : Number.MAX_SAFE_INTEGER;
  const lines = text.split(/\r?\n/);
  const items: TocItem[] = [];
  for (let i = tocStart; i < Math.min(lines.length, tocEnd); i++) {
    const line = lines[i];
    // Match "1. ...", "1) ...", "- ...", "* ..."
    const m = line.match(/^\s*(?:\d+[.)]|[-*])\s+(.+?)\s*$/);
    if (m) {
      const raw = m[1].trim();
      // Strip trailing markdown links: "[Titre](#anchor)" -> "Titre"
      const cleaned = raw.replace(/^\[(.+?)\]\(.+?\)$/, "$1");
      items.push({ raw, title: cleaned, line: i + 1 });
    }
  }
  return { items, tocLine: tocStart };
}

/**
 * Extract chapter titles from body headings.
 * A chapter is any "## ..." heading that is not introduction/conclusion/back-matter
 * AND is located after the TOC.
 *
 * If headings include "## Chapitre N. <title>" pattern, we use that prioritized
 * (the heading is then "<title>" with the "Chapitre N." prefix stripped).
 */
function extractChapters(headings: Heading[], tocLine: number | null): { title: string; line: number }[] {
  const startLine = tocLine ?? 0;
  const results: { title: string; line: number }[] = [];
  for (const h of headings) {
    if (h.line <= startLine) continue;
    if (h.level !== 2) continue;
    const norm = normalize(h.text);
    if (TOC_HEADINGS.has(norm)) continue;
    if (FRONTMATTER_HEADINGS.has(norm)) continue;
    if (BACKMATTER_HEADINGS.has(norm)) continue;
    if (norm.startsWith("annexe ")) continue;

    // Strip "Chapitre N." or "Chapitre N : " or "Chapitre N — " prefix
    const stripped = h.text.replace(/^chapitre\s+\d+\s*[.:—–\-]\s*/i, "").trim();
    results.push({ title: stripped, line: h.line });
  }
  return results;
}

export function checkToc(text: string): TocFinding[] {
  const headings = parseHeadings(text);
  const { items, tocLine } = parseTocItems(text, headings);
  const findings: TocFinding[] = [];

  if (tocLine === null) {
    findings.push({
      type: "toc_not_found",
      severity: "warning",
      message: "Aucun sommaire trouvé (recherché : ## Sommaire / ## Table des matières).",
    });
    return findings;
  }

  const chapters = extractChapters(headings, tocLine);

  // Length mismatch
  if (items.length !== chapters.length) {
    findings.push({
      type: "toc_chapter_mismatch",
      severity: "error",
      message: `Le sommaire annonce ${items.length} entrée(s) mais le livre contient ${chapters.length} chapitre(s).`,
    });
  }

  // Pairwise compare
  const max = Math.max(items.length, chapters.length);
  for (let i = 0; i < max; i++) {
    const tocTitle = items[i]?.title;
    const chapTitle = chapters[i]?.title;
    const tocNorm = tocTitle ? normalize(tocTitle) : null;
    const chapNorm = chapTitle ? normalize(chapTitle) : null;

    if (tocTitle && !chapTitle) {
      findings.push({
        type: "toc_missing_in_body",
        severity: "error",
        message: `Sommaire #${i + 1} "${tocTitle}" — pas de chapitre correspondant dans le corps du livre.`,
        expected: tocTitle,
        index: i,
      });
    } else if (!tocTitle && chapTitle) {
      findings.push({
        type: "toc_extra_in_body",
        severity: "error",
        message: `Chapitre #${i + 1} "${chapTitle}" présent dans le corps mais absent du sommaire.`,
        actual: chapTitle,
        index: i,
      });
    } else if (tocNorm !== chapNorm) {
      findings.push({
        type: "toc_order_mismatch",
        severity: "error",
        message: `Position #${i + 1} : sommaire dit "${tocTitle}", corps dit "${chapTitle}".`,
        expected: tocTitle,
        actual: chapTitle,
        index: i,
      });
    }
  }
  return findings;
}
