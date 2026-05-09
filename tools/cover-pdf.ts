/**
 * Embed a paperback cover PNG into a single-page PDF at exact KDP dimensions.
 *
 * KDP exige un PDF (et pas un PNG) pour la couverture broche.
 * On part du PNG deja capture par html-to-png.ts (rendu @ 300 DPI), on le
 * reembarque dans un PDF dont la page fait exactement (cover_w_in x cover_h_in)
 * pouces. La resolution effective du bitmap reste 300 DPI parce que le PNG
 * d'origine fait deja la bonne taille en pixels.
 *
 * Usage:
 *   tsx tools/cover-pdf.ts --book path/to/book.md
 *   tsx tools/cover-pdf.ts --png path.png --out path.pdf --width-in 10.51 --height-in 8.25
 */

import fs from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { BookSchema, readMd } from "./lib/frontmatter.ts";
import { bookPaths, ensureDir } from "./lib/paths.ts";
import { computePaperbackCover } from "./kdp-cover-calculator.ts";
import type { PaperKey, TrimSizeKey } from "./lib/trim-sizes.ts";

const POINTS_PER_INCH = 72; // PDF unit

interface PdfOptions {
  pngPath: string;
  outPath: string;
  widthIn: number;
  heightIn: number;
}

export async function pngToCoverPdf(opts: PdfOptions): Promise<void> {
  if (!fs.existsSync(opts.pngPath)) {
    throw new Error(`PNG introuvable: ${opts.pngPath}`);
  }
  const pngBytes = fs.readFileSync(opts.pngPath);
  const pdf = await PDFDocument.create();
  pdf.setTitle(path.basename(opts.outPath));
  pdf.setProducer("create-book-agent / pdf-lib");

  const png = await pdf.embedPng(pngBytes);
  const pageW = opts.widthIn * POINTS_PER_INCH;
  const pageH = opts.heightIn * POINTS_PER_INCH;
  const page = pdf.addPage([pageW, pageH]);
  page.drawImage(png, {
    x: 0,
    y: 0,
    width: pageW,
    height: pageH,
  });

  const bytes = await pdf.save();
  ensureDir(path.dirname(opts.outPath));
  fs.writeFileSync(opts.outPath, bytes);
}

/**
 * Convenience: read book.md, recompute KDP dimensions from frontmatter
 * (trim + paper + estimated_pages) and embed `covers/paperback.png` into
 * `covers/paperback.pdf`.
 */
export async function buildPaperbackCoverPdf(
  bookMdPath: string,
): Promise<{ pdfPath: string; widthIn: number; heightIn: number; pages: number }> {
  const { data: book } = readMd(bookMdPath, BookSchema);
  const personaSlug = book.persona;
  const bookSlug = path.basename(path.dirname(bookMdPath));
  const out = bookPaths(personaSlug, bookSlug);

  const pages = book.estimated_pages ?? 180;
  const dims = computePaperbackCover({
    trim: book.trim_size as TrimSizeKey,
    paper: book.paper_type as PaperKey,
    pages,
  });

  if (!fs.existsSync(out.paperbackPng)) {
    throw new Error(
      `paperback.png manquant (${out.paperbackPng}). Lance d'abord: tsx tools/html-to-png.ts ...`,
    );
  }

  await pngToCoverPdf({
    pngPath: out.paperbackPng,
    outPath: out.paperbackPdf,
    widthIn: dims.cover_w_in,
    heightIn: dims.cover_h_in,
  });

  return {
    pdfPath: out.paperbackPdf,
    widthIn: dims.cover_w_in,
    heightIn: dims.cover_h_in,
    pages,
  };
}

// ---- CLI ------------------------------------------------------------------

function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        out[key] = next;
        i++;
      } else {
        out[key] = "true";
      }
    }
  }
  return out;
}

const isDirectRun = import.meta.url === `file://${process.argv[1]}`;
if (isDirectRun) {
  const args = parseArgs(process.argv.slice(2));
  (async () => {
    if (args.book) {
      const r = await buildPaperbackCoverPdf(args.book);
      console.log(JSON.stringify(r, null, 2));
      return;
    }
    if (args.png && args.out && args["width-in"] && args["height-in"]) {
      await pngToCoverPdf({
        pngPath: args.png,
        outPath: args.out,
        widthIn: Number(args["width-in"]),
        heightIn: Number(args["height-in"]),
      });
      console.log(`Saved ${args.out}`);
      return;
    }
    console.error(
      "Usage:\n" +
        "  tsx tools/cover-pdf.ts --book path/to/book.md\n" +
        "  tsx tools/cover-pdf.ts --png path.png --out path.pdf --width-in 10.51 --height-in 8.25",
    );
    process.exit(1);
  })().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
