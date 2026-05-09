/**
 * Render book.md -> PDF interior at exact KDP trim dimensions, using:
 *
 *   pandoc <md> -t html5 --standalone --css <interior.css> --metadata title:"..."
 *   then Chromium (Playwright) to print to PDF with custom @page size.
 *
 * Pandoc is required (brew install pandoc).
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { BookSchema, readMd } from "./lib/frontmatter.ts";
import {
  bookPaths,
  ensureDir,
  TEMPLATES_DIR,
} from "./lib/paths.ts";
import {
  TRIM_SIZES,
  minGutterInch,
  DEFAULT_OUTER_MARGIN_INCH,
  type TrimSizeKey,
} from "./lib/trim-sizes.ts";

interface BuildOptions {
  bookMdPath: string;
}

export async function buildInteriorPdf(opts: BuildOptions): Promise<{
  pdfPath: string;
  pages: number;
}> {
  // 1. Parse book frontmatter and content
  const { data: book, content } = readMd(opts.bookMdPath, BookSchema);
  const personaSlug = book.persona;
  const bookSlug = path.basename(path.dirname(opts.bookMdPath));
  const out = bookPaths(personaSlug, bookSlug);
  ensureDir(out.output);

  // 2. Pandoc: md -> html (body fragment we will wrap with our shell)
  const tmpDir = fs.mkdtempSync(path.join(out.output, ".build-"));
  const fragmentPath = path.join(tmpDir, "body.html");
  try {
    execFileSync(
      "pandoc",
      [
        opts.bookMdPath,
        "-f",
        "markdown",
        "-t",
        "html5",
        "--no-highlight",
        "-o",
        fragmentPath,
      ],
      { stdio: ["ignore", "inherit", "inherit"] },
    );
  } catch (err) {
    throw new Error(
      "pandoc failed. Ensure pandoc is installed: brew install pandoc\n" +
        (err as Error).message,
    );
  }

  // 3. Compute @page geometry
  const trim = TRIM_SIZES[book.trim_size as TrimSizeKey];
  const estPages = book.estimated_pages ?? 180;
  const gutter = minGutterInch(estPages);
  const outer = DEFAULT_OUTER_MARGIN_INCH;

  const css = fs.readFileSync(
    path.join(TEMPLATES_DIR, "pdf", "interior.css"),
    "utf8",
  );

  const rawFragment = fs.readFileSync(fragmentPath, "utf8");
  // Strip the first <h1> from the fragment — it duplicates the dedicated title page.
  const fragment = rawFragment.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/, "");
  const titleEsc = book.title.replace(/"/g, '&quot;');
  const subtitleHtml = book.subtitle
    ? `<p class="title-page__subtitle">${escapeHtml(book.subtitle)}</p>`
    : "";
  const authorHtml = `<p class="title-page__author">${escapeHtml(book.author)}</p>`;
  const html = `<!doctype html>
<html lang="${book.language}">
<head>
  <meta charset="utf-8" />
  <title>${titleEsc}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,700;1,400;1,700&family=Playfair+Display:wght@400;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --trim-w: ${trim.w}in;
      --trim-h: ${trim.h}in;
      --mi: ${gutter}in;   /* inside */
      --mo: ${outer}in;    /* outside */
      --mt: ${outer}in;    /* top */
      --mb: ${outer}in;    /* bottom */
    }
  </style>
  <style>${css}</style>
</head>
<body>
  <section class="title-page">
    <h1 class="title-page__title">${escapeHtml(book.title)}</h1>
    ${subtitleHtml}
    ${authorHtml}
  </section>
  ${fragment}
</body>
</html>`;
  const wrapped = path.join(tmpDir, "interior.html");
  fs.writeFileSync(wrapped, html, "utf8");

  // 4. Print to PDF via Chromium
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  let pages = 0;
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto("file://" + path.resolve(wrapped), {
      waitUntil: "networkidle",
    });
    await page.evaluate(() => (document as any).fonts?.ready);
    await page.pdf({
      path: out.pdf,
      width: `${trim.w}in`,
      height: `${trim.h}in`,
      printBackground: true,
      preferCSSPageSize: true,
      margin: {
        top: `${outer}in`,
        bottom: `${outer}in`,
        left: `${gutter}in`,
        right: `${outer}in`,
      },
    });
    // Quick page count via pdfinfo if available, else estimate from word count.
    pages = await estimatePdfPages(out.pdf);
  } finally {
    await browser.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  void content; // (silence unused)
  return { pdfPath: out.pdf, pages };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function estimatePdfPages(pdfPath: string): Promise<number> {
  // Try pdfinfo (poppler) first.
  try {
    const out = execFileSync("pdfinfo", [pdfPath], { encoding: "utf8" });
    const m = out.match(/^Pages:\s+(\d+)/m);
    if (m) return Number(m[1]);
  } catch {
    /* fall through */
  }
  // Fallback: parse the PDF for /Type /Page occurrences.
  const buf = fs.readFileSync(pdfPath);
  const matches = buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g);
  return matches ? matches.length : 0;
}

// ---- CLI ------------------------------------------------------------------

const isDirectRun = import.meta.url === `file://${process.argv[1]}`;
if (isDirectRun) {
  const arg = process.argv[2];
  if (!arg || !arg.endsWith(".md")) {
    console.error("Usage: tsx tools/md-to-pdf.ts path/to/book.md");
    process.exit(1);
  }
  buildInteriorPdf({ bookMdPath: arg })
    .then((r) => console.log(JSON.stringify(r, null, 2)))
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
