/**
 * Generic quality checks for book.md:
 *  - double spaces inside paragraphs
 *  - 3+ consecutive blank lines
 *  - heading level skips (## then #### without ###)
 *  - inconsistent quote marks (mix of "..." and "..." within a single paragraph)
 *  - missing space after sentence-ending punctuation (. ? ! followed by uppercase
 *    letter without space)
 *  - long paragraphs (> 600 chars) — readability flag, not error
 *  - same word repeated 4+ times in the same paragraph (excluding stopwords)
 *  - smart-quote / curly-quote vs straight-quote inconsistency
 */

export interface QualityFinding {
  category:
    | "double_space"
    | "blank_lines"
    | "heading_skip"
    | "missing_space_after_punct"
    | "long_paragraph"
    | "word_repetition"
    | "mixed_quotes";
  severity: "error" | "warning" | "info";
  line: number;
  col: number;
  match: string;
  message: string;
  context: string;
}

const STOPWORDS = new Set<string>([
  "le", "la", "les", "un", "une", "des", "de", "du", "d", "l",
  "et", "ou", "mais", "donc", "or", "ni", "car",
  "que", "qui", "quoi", "dont", "où",
  "ce", "cet", "cette", "ces", "ça",
  "il", "elle", "on", "ils", "elles", "je", "tu", "nous", "vous",
  "me", "te", "se", "lui", "leur", "leurs",
  "mon", "ma", "mes", "ton", "ta", "tes", "son", "sa", "ses",
  "notre", "votre", "nos", "vos",
  "à", "au", "aux", "en", "dans", "sur", "sous", "par", "pour", "avec", "sans", "vers", "chez",
  "est", "sont", "était", "étaient", "sera", "seront", "été", "être",
  "a", "as", "ai", "ont", "avait", "avaient",
  "fait", "faire", "peut", "peuvent",
  "pas", "ne", "n", "non", "oui", "très", "plus", "moins", "aussi", "déjà", "encore",
  "si", "comme", "ainsi", "alors",
  "tout", "tous", "toute", "toutes", "même", "mêmes", "autre", "autres",
]);

function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n - 1) + "…";
}

export function detectDoubleSpaces(text: string): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const lines = text.split(/\r?\n/);
  let inFence = false;
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (line.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    // Skip indented (code-like) lines
    if (line.startsWith("    ") || line.startsWith("\t")) continue;
    const re = /(?<=\S)  +(?=\S)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line)) !== null) {
      findings.push({
        category: "double_space",
        severity: "warning",
        line: li + 1,
        col: m.index + 1,
        match: "(double space)",
        message: "Double espace dans une phrase.",
        context: truncate(line, 120),
      });
    }
  }
  return findings;
}

export function detectExtraBlankLines(text: string): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const lines = text.split(/\r?\n/);
  let blankRun = 0;
  let runStart = 0;
  for (let li = 0; li < lines.length; li++) {
    if (lines[li].trim() === "") {
      if (blankRun === 0) runStart = li + 1;
      blankRun++;
    } else {
      if (blankRun >= 3) {
        findings.push({
          category: "blank_lines",
          severity: "warning",
          line: runStart,
          col: 1,
          match: `${blankRun} lignes vides`,
          message: `${blankRun} lignes vides consécutives. Garder au plus 1 ligne vide entre paragraphes.`,
          context: "",
        });
      }
      blankRun = 0;
    }
  }
  return findings;
}

export function detectHeadingSkips(text: string): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const lines = text.split(/\r?\n/);
  let lastLevel = 0;
  let inFence = false;
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (line.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (!m) continue;
    const level = m[1].length;
    if (lastLevel > 0 && level > lastLevel + 1) {
      findings.push({
        category: "heading_skip",
        severity: "warning",
        line: li + 1,
        col: 1,
        match: m[0],
        message: `Saut de niveau de heading (h${lastLevel} -> h${level}). Insérer un h${lastLevel + 1} ou réduire ce heading.`,
        context: truncate(line, 120),
      });
    }
    lastLevel = level;
  }
  return findings;
}

export function detectMissingSpaceAfterPunct(text: string): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const lines = text.split(/\r?\n/);
  let inFence = false;
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (line.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    // [.?!] immediately followed by an uppercase letter (without space)
    // Avoid matching URLs and common abbreviations.
    const re = /([.?!])([A-ZÀ-Ý])/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line)) !== null) {
      // Heuristic: skip if preceded by a digit (e.g., "5.Hello" rare but) or if part of URL pattern.
      const before = line.slice(Math.max(0, m.index - 6), m.index + 2);
      if (/https?:|www\./i.test(before)) continue;
      findings.push({
        category: "missing_space_after_punct",
        severity: "warning",
        line: li + 1,
        col: m.index + 1,
        match: m[0],
        message: `Espace manquant apres "${m[1]}".`,
        context: truncate(line, 120),
      });
    }
  }
  return findings;
}

export function detectLongParagraphs(text: string, maxChars = 800): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const lines = text.split(/\r?\n/);
  let buf: string[] = [];
  let startLine = 0;
  let inFence = false;
  const flush = () => {
    if (buf.length === 0) return;
    const joined = buf.join(" ");
    if (joined.length > maxChars) {
      findings.push({
        category: "long_paragraph",
        severity: "info",
        line: startLine,
        col: 1,
        match: `${joined.length} caractères`,
        message: `Paragraphe long (${joined.length} car.). Décomposer pour la lecture confort.`,
        context: truncate(joined, 120),
      });
    }
    buf = [];
    startLine = 0;
  };
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (line.startsWith("```")) {
      flush();
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (line.startsWith("#") || line.startsWith(">")) {
      flush();
      continue;
    }
    if (line.trim() === "") {
      flush();
      continue;
    }
    // Skip lists and tables — they're not "paragraphs"
    if (/^\s*(\d+[.)]|[-*+])\s/.test(line) || /^\s*\|/.test(line)) {
      flush();
      continue;
    }
    if (buf.length === 0) startLine = li + 1;
    buf.push(line);
  }
  flush();
  return findings;
}

export function detectWordRepetition(text: string): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const paragraphs: { text: string; startLine: number }[] = [];
  const lines = text.split(/\r?\n/);
  let buf: string[] = [];
  let startLine = 0;
  let inFence = false;
  const flush = () => {
    if (buf.length === 0) return;
    paragraphs.push({ text: buf.join(" "), startLine });
    buf = [];
    startLine = 0;
  };
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (line.startsWith("```")) {
      flush();
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (line.startsWith("#") || line.startsWith(">") || line.trim() === "") {
      flush();
      continue;
    }
    if (buf.length === 0) startLine = li + 1;
    buf.push(line);
  }
  flush();

  for (const p of paragraphs) {
    if (p.text.length < 200) continue; // small paragraphs OK
    const words = p.text.toLowerCase().match(/[a-zà-ÿ]{3,}/g);
    if (!words) continue;
    const counts = new Map<string, number>();
    for (const w of words) {
      if (STOPWORDS.has(w)) continue;
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
    for (const [w, n] of counts) {
      if (n >= 4) {
        findings.push({
          category: "word_repetition",
          severity: "info",
          line: p.startLine,
          col: 1,
          match: w,
          message: `Mot "${w}" répété ${n} fois dans le même paragraphe.`,
          context: truncate(p.text, 120),
        });
      }
    }
  }
  return findings;
}

export function detectMixedQuotes(text: string): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const lines = text.split(/\r?\n/);
  let inFence = false;
  // Per-paragraph: did we see straight " AND any of « » " " inside?
  let straight = false;
  let curly = false;
  let startLine = 0;
  const flush = () => {
    if (straight && curly && startLine > 0) {
      findings.push({
        category: "mixed_quotes",
        severity: "info",
        line: startLine,
        col: 1,
        match: `straight + curly`,
        message: "Mélange de guillemets droits (\") et typographiques (« » “ ”) dans le même paragraphe.",
        context: "",
      });
    }
    straight = false;
    curly = false;
    startLine = 0;
  };
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (line.startsWith("```")) {
      flush();
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (line.trim() === "" || line.startsWith("#")) {
      flush();
      continue;
    }
    if (startLine === 0) startLine = li + 1;
    if (/"/.test(line)) straight = true;
    if (/[«»“”]/.test(line)) curly = true;
  }
  flush();
  return findings;
}

export function detectAllQuality(text: string): QualityFinding[] {
  return [
    ...detectDoubleSpaces(text),
    ...detectExtraBlankLines(text),
    ...detectHeadingSkips(text),
    ...detectMissingSpaceAfterPunct(text),
    ...detectLongParagraphs(text),
    ...detectWordRepetition(text),
    ...detectMixedQuotes(text),
  ].sort((a, b) => a.line - b.line || a.col - b.col);
}
