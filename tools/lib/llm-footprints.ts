/**
 * Detect typographic and lexical markers that betray LLM-generated content.
 * Source rule file: .claude/anti-llm-footprints.md
 */

export type FootprintCategory =
  | "em_dash"
  | "en_dash"
  | "title_case_fr"
  | "emoji"
  | "decorative_md"
  | "banned_phrase_fr"
  | "banned_phrase_en"
  | "banned_word_overuse"
  | "hedging";

export interface FootprintFinding {
  category: FootprintCategory;
  severity: "error" | "warning";
  line: number;
  col: number;
  match: string;
  message: string;
  context: string;
}

const BANNED_PHRASES_FR: { pattern: RegExp; msg: string; sev: "error" | "warning" }[] = [
  { pattern: /(?<=^|[.?!]\s+|[\n\r]\s*)(en conclusion|pour conclure|en d[eé]finitive|en somme|en r[eé]sum[eé])\b/gi, msg: "Transition de clôture LLM-typique en début de phrase", sev: "warning" },
  { pattern: /(?<=^|[.?!]\s+|[\n\r]\s*)(de plus|par ailleurs|qui plus est|en outre)\b/gi, msg: "Transition LLM-typique en début de phrase", sev: "warning" },
  { pattern: /\bil est important de (noter|souligner|pr[eé]ciser|comprendre|mentionner) (que|de)\b/gi, msg: "Tournure LLM-typique \"il est important de...\"", sev: "error" },
  { pattern: /\bil convient de\b/gi, msg: "Remplissage \"il convient de\"", sev: "warning" },
  { pattern: /\bil s['']agit (l[aà]|simplement) de\b/gi, msg: "Remplissage \"il s'agit de\"", sev: "warning" },
  { pattern: /\bdans le monde d['']aujourd['']hui\b/gi, msg: "Cliché LLM \"dans le monde d'aujourd'hui\"", sev: "error" },
  { pattern: /\b(à|a) l['']heure actuelle\b/gi, msg: "Cliché LLM \"à l'heure actuelle\"", sev: "warning" },
  { pattern: /\b(à|a) notre [eé]poque\b/gi, msg: "Cliché LLM \"à notre époque\"", sev: "warning" },
  { pattern: /\bv[eé]ritable (aventure|voyage|parcours|odyss[eé]e)\b/gi, msg: "Métaphore générique LLM", sev: "error" },
  { pattern: /\bembrasser (le|la|les|votre|son|sa|ses|cette|ce|ces)\b/gi, msg: "Verbe LLM-typique \"embrasser\"", sev: "error" },
  { pattern: /\btranscender\b/gi, msg: "Verbe LLM-typique \"transcender\"", sev: "warning" },
  { pattern: /\b(plonger|naviguer|se lancer) dans\b/gi, msg: "Verbe LLM-typique (plonger / naviguer dans)", sev: "warning" },
  { pattern: /\bexplorer ensemble\b/gi, msg: "Tournure LLM-typique \"explorer ensemble\"", sev: "error" },
  { pattern: /\bd[eé]mystifier\b/gi, msg: "Verbe LLM-typique \"démystifier\" (souvent vide)", sev: "warning" },
  { pattern: /\b(transformateur|transformatrice|transformatrices)\b/gi, msg: "Adjectif gonflé \"transformateur\"", sev: "warning" },
  { pattern: /\b(r[eé]volutionnaire|r[eé]volutionnaires)\b/gi, msg: "Adjectif gonflé \"révolutionnaire\"", sev: "warning" },
  { pattern: /\b(incontournable|incontournables)\b/gi, msg: "Adjectif gonflé \"incontournable\"", sev: "warning" },
  { pattern: /\bv[eé]ritablement\b/gi, msg: "Adverbe gonflé \"véritablement\"", sev: "warning" },
];

const BANNED_PHRASES_EN: { pattern: RegExp; msg: string; sev: "error" | "warning" }[] = [
  { pattern: /\bin conclusion\b/gi, msg: "EN: \"in conclusion\" cliché", sev: "warning" },
  { pattern: /\b(furthermore|moreover|additionally)\b/gi, msg: "EN: transition cliché", sev: "warning" },
  { pattern: /\bit['']?s? (important|worth) (to note|mentioning|noting)\b/gi, msg: "EN: \"it is important to note\"", sev: "error" },
  { pattern: /\b(delve|delves|delved|delving) into\b/gi, msg: "EN: \"delve into\" — marqueur LLM #1", sev: "error" },
  { pattern: /\b(embark|embarks|embarked|embarking) on\b/gi, msg: "EN: \"embark on\"", sev: "error" },
  { pattern: /\bnavigate the\b/gi, msg: "EN: \"navigate the\"", sev: "warning" },
  { pattern: /\bunleash (the|your) (power|potential)\b/gi, msg: "EN: \"unleash the power\"", sev: "error" },
  { pattern: /\bin today['']s fast-paced world\b/gi, msg: "EN: \"in today's fast-paced world\"", sev: "error" },
  { pattern: /\b(tapestry|landscape|realm) of\b/gi, msg: "EN: métaphore générique", sev: "warning" },
  { pattern: /\bjourney (to|into|of|towards|through)\b/gi, msg: "EN: \"journey\" usage générique", sev: "warning" },
  { pattern: /\b(robust|comprehensive|transformative|pivotal|profound)\b/gi, msg: "EN: adjectif gonflé", sev: "warning" },
  { pattern: /\bnot only [^.]{0,80}? but also\b/gi, msg: "EN: structure \"not only... but also\" en boucle", sev: "warning" },
];

const HEDGING: { pattern: RegExp; msg: string; sev: "error" | "warning" }[] = [
  { pattern: /\bon peut dire que\b/gi, msg: "Hedging \"on peut dire que\"", sev: "warning" },
  { pattern: /\bd['']une certaine mani[eè]re\b/gi, msg: "Hedging \"d'une certaine manière\"", sev: "warning" },
  { pattern: /\bdans une certaine mesure\b/gi, msg: "Hedging \"dans une certaine mesure\"", sev: "warning" },
  { pattern: /\bil y a ceux qui [^.]{0,80}? et ceux qui\b/gi, msg: "Évitement \"il y a ceux qui...\"", sev: "warning" },
];

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{1F000}-\u{1F02F}\u{1F100}-\u{1F1FF}\u{2300}-\u{23FF}]/gu;

const DECORATIVE_LINE_RE = /^\s*([=]{3,}|[~]{3,}|[-]{6,}|[—]{3,}|[–]{3,}|[\*]{6,})\s*$/;

const FENCE_RE = /^```/;

/**
 * Detect em-dashes (U+2014) and en-dashes (U+2013) used as connectors.
 * Allowed exception: number/page ranges like "12-15" or "p. 12—15" — these
 * use ASCII "-" usually, but if someone typed em-dash inside numerals we don't
 * flag.
 */
export function detectDashes(text: string): FootprintFinding[] {
  const findings: FootprintFinding[] = [];
  const lines = text.split(/\r?\n/);
  let inFence = false;
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (FENCE_RE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch !== "—" && ch !== "–") continue;
      const prev = line[i - 1] ?? "";
      const next = line[i + 1] ?? "";
      // Allow if both sides are digits (range like "2024–2026")
      if (/[0-9]/.test(prev) && /[0-9]/.test(next)) continue;
      findings.push({
        category: ch === "—" ? "em_dash" : "en_dash",
        severity: "error",
        line: li + 1,
        col: i + 1,
        match: ch,
        message:
          ch === "—"
            ? "Tiret cadratin (—) — marqueur LLM #1. Remplacer par virgule, parenthèses, deux-points ou point."
            : "Tiret demi-cadratin (–) — connecteur LLM. Idem.",
        context: truncate(line, 120),
      });
    }
  }
  return findings;
}

/**
 * Detect heading lines that are written in Title Case in French.
 * Heuristic: a line starting with `# ` where 2+ words after the first start with a capital.
 * Proper nouns and acronyms are tolerated up to 1 occurrence.
 */
export function detectFrenchTitleCase(text: string): FootprintFinding[] {
  const findings: FootprintFinding[] = [];
  const lines = text.split(/\r?\n/);
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    const m = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (!m) continue;
    const text = m[2];
    const words = text.split(/\s+/).filter((w) => w.length > 0);
    if (words.length < 3) continue;
    let capitalized = 0;
    for (let i = 1; i < words.length; i++) {
      const w = words[i].replace(/^[«"'\(\[]+/, "").replace(/[,.;:!?»"'\)\]]+$/, "");
      if (w.length === 0) continue;
      // Skip all-uppercase tokens (acronyms): SCM, SISA, IDEL, BNC, CARPIMKO...
      if (w.length >= 2 && w === w.toUpperCase() && /[A-Z]/.test(w)) continue;
      // Skip Roman numerals
      if (/^(I{1,3}V?I*|V|VI{1,3}X?|IX|X{1,3})$/.test(w)) continue;
      const c = w[0];
      if (c === c.toUpperCase() && c !== c.toLowerCase()) {
        capitalized++;
      }
    }
    const ratio = capitalized / (words.length - 1);
    if (capitalized >= 2 && ratio >= 0.4) {
      findings.push({
        category: "title_case_fr",
        severity: "error",
        line: li + 1,
        col: 1,
        match: text,
        message: `Heading en Title Case (${capitalized}/${words.length - 1} mots majuscule). En français, seul le premier mot et les noms propres prennent la majuscule.`,
        context: truncate(line, 120),
      });
    }
  }
  return findings;
}

export function detectEmojis(text: string): FootprintFinding[] {
  const findings: FootprintFinding[] = [];
  const lines = text.split(/\r?\n/);
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    let m: RegExpExecArray | null;
    EMOJI_RE.lastIndex = 0;
    while ((m = EMOJI_RE.exec(line)) !== null) {
      findings.push({
        category: "emoji",
        severity: "error",
        line: li + 1,
        col: m.index + 1,
        match: m[0],
        message: "Emoji détecté — pas d'emojis dans le corps du livre ni les titres.",
        context: truncate(line, 120),
      });
    }
  }
  return findings;
}

export function detectDecorativeLines(text: string): FootprintFinding[] {
  const findings: FootprintFinding[] = [];
  const lines = text.split(/\r?\n/);
  let inFence = false;
  for (let li = 0; li < lines.length; li++) {
    if (FENCE_RE.test(lines[li])) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (DECORATIVE_LINE_RE.test(lines[li])) {
      // Allow `---` (3 dashes only) — that's a valid Markdown horizontal rule.
      const trimmed = lines[li].trim();
      if (trimmed === "---") continue;
      findings.push({
        category: "decorative_md",
        severity: "warning",
        line: li + 1,
        col: 1,
        match: trimmed,
        message: "Ligne décorative non standard. Utiliser `---` (3 tirets) pour une séparation horizontale, sinon supprimer.",
        context: truncate(lines[li], 120),
      });
    }
  }
  return findings;
}

export function detectBannedPhrases(text: string): FootprintFinding[] {
  const findings: FootprintFinding[] = [];
  const lines = text.split(/\r?\n/);
  let inFence = false;
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (FENCE_RE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const all = [
      ...BANNED_PHRASES_FR.map((p) => ({ ...p, cat: "banned_phrase_fr" as const })),
      ...BANNED_PHRASES_EN.map((p) => ({ ...p, cat: "banned_phrase_en" as const })),
      ...HEDGING.map((p) => ({ ...p, cat: "hedging" as const })),
    ];
    for (const { pattern, msg, sev, cat } of all) {
      pattern.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = pattern.exec(line)) !== null) {
        findings.push({
          category: cat,
          severity: sev,
          line: li + 1,
          col: m.index + 1,
          match: m[0],
          message: msg,
          context: truncate(line, 120),
        });
      }
    }
  }
  return findings;
}

/**
 * Count overuse of inflated adjectives (crucial, fondamental, puissant, ...) -
 * threshold = 4 occurrences in the whole document.
 */
export function detectAdjectiveOveruse(text: string): FootprintFinding[] {
  const findings: FootprintFinding[] = [];
  const inflated = /\b(crucial|cruciale|cruciaux|cruciales|fondamental|fondamentale|fondamentaux|fondamentales|puissant|puissante|puissants|puissantes|authentique|authentiques|v[eé]ritable|v[eé]ritables)\b/gi;
  const lines = text.split(/\r?\n/);
  const occurrences: { line: number; col: number; word: string; lineText: string }[] = [];
  let inFence = false;
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (FENCE_RE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    inflated.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = inflated.exec(line)) !== null) {
      occurrences.push({ line: li + 1, col: m.index + 1, word: m[0], lineText: line });
    }
  }
  if (occurrences.length >= 4) {
    for (const occ of occurrences) {
      findings.push({
        category: "banned_word_overuse",
        severity: "warning",
        line: occ.line,
        col: occ.col,
        match: occ.word,
        message: `Adjectif gonflé "${occ.word}" — ${occurrences.length} occurrences dans le document. Cible : 0 ou 1.`,
        context: truncate(occ.lineText, 120),
      });
    }
  }
  return findings;
}

export function detectAllFootprints(text: string): FootprintFinding[] {
  return [
    ...detectDashes(text),
    ...detectFrenchTitleCase(text),
    ...detectEmojis(text),
    ...detectDecorativeLines(text),
    ...detectBannedPhrases(text),
    ...detectAdjectiveOveruse(text),
  ].sort((a, b) => a.line - b.line || a.col - b.col);
}

function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n - 1) + "…";
}
