/**
 * Render Handlebars cover templates -> standalone HTML files (Kindle + Paperback).
 *
 * Usage:
 *   tsx tools/render-cover.ts \
 *     --book collections/<slug>/books/<book>/book.md \
 *     [--blurb path/to/blurb.txt] \
 *     [--isbn 978...]
 *
 * Produces:
 *   covers/kindle.html
 *   covers/paperback.html
 */

import fs from "node:fs";
import path from "node:path";
import Handlebars from "handlebars";
import { BookSchema, PersonaSchema, readMd } from "./lib/frontmatter.ts";
import {
  bookPaths,
  ensureDir,
  personaPaths,
  TEMPLATES_DIR,
} from "./lib/paths.ts";
import {
  computeKindleCover,
  computePaperbackCover,
} from "./kdp-cover-calculator.ts";
import { BLEED_INCH, DPI, type PaperKey, type TrimSizeKey } from "./lib/trim-sizes.ts";

interface RenderOptions {
  bookMdPath: string;
  blurb?: string;
  isbn?: string;
  hook?: string;
}

const DEFAULT_PALETTE = {
  primary: "#f4d160",
  secondary: "#e8e8e8",
  accent: "#f4d160",
  bg: "#1a1a1a",
  fg: "#f5f5f0",
};
const DEFAULT_FONTS = { display: "Playfair Display", body: "Lora" };

function fontUrlPart(name: string, weights = "400;600;700;800"): string {
  return `${name.replace(/ /g, "+")}:wght@${weights}`;
}

export async function renderCovers(opts: RenderOptions): Promise<{
  kindleHtml: string;
  paperbackHtml: string;
}> {
  const { data: book } = readMd(opts.bookMdPath, BookSchema);
  const personaSlug = book.persona;
  const persona = readMd(
    personaPaths(personaSlug).persona,
    PersonaSchema,
  ).data;

  const bookSlug = path.basename(path.dirname(opts.bookMdPath));
  const out = bookPaths(personaSlug, bookSlug);
  ensureDir(out.covers);

  const palette = { ...DEFAULT_PALETTE, ...(persona.palette ?? {}) };
  const fonts = { ...DEFAULT_FONTS, ...(persona.fonts ?? {}) };

  const pages = book.estimated_pages ?? 180;
  const paperback = computePaperbackCover({
    trim: book.trim_size as TrimSizeKey,
    paper: book.paper_type as PaperKey,
    pages,
  });
  const kindle = computeKindleCover();

  const blurb =
    opts.blurb && fs.existsSync(opts.blurb)
      ? fs.readFileSync(opts.blurb, "utf8")
      : "Resume du livre. Remplacez ce paragraphe par un texte de 4e de couverture qui accroche le lecteur en moins de 200 mots.\n\nUn second paragraphe pour developper l'angle et la promesse du livre.";

  const blurbParagraphs = blurb
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const sharedCtx = {
    title: book.title,
    subtitle: book.subtitle ?? "",
    author: book.author,
    language: book.language,
    label: persona.niche.split(",")[0]?.trim() || "Essai",
    palette,
    fonts,
    fontDisplayUrl: fontUrlPart(fonts.display),
    fontBodyUrl: fontUrlPart(fonts.body),
    blurb,
    blurbParagraphs,
    backHook: opts.hook ?? "",
    isbn: opts.isbn ?? "a generer",
  };

  // Kindle
  const kindleTpl = Handlebars.compile(
    fs.readFileSync(
      path.join(TEMPLATES_DIR, "covers", "kindle.html.hbs"),
      "utf8",
    ),
  );
  const kindleHtml = kindleTpl({
    ...sharedCtx,
    dims: {
      width_px: kindle.width_px,
      height_px: kindle.height_px,
    },
  });
  fs.writeFileSync(out.kindleHtml, kindleHtml, "utf8");

  // Paperback
  const paperbackTpl = Handlebars.compile(
    fs.readFileSync(
      path.join(TEMPLATES_DIR, "covers", "paperback.html.hbs"),
      "utf8",
    ),
  );
  const paperbackHtml = paperbackTpl({
    ...sharedCtx,
    dims: {
      cover_w_px: paperback.cover_w_px,
      cover_h_px: paperback.cover_h_px,
      cover_w_in: paperback.cover_w_in,
      cover_h_in: paperback.cover_h_in,
      spine_w_px: paperback.spine_w_px,
      trim_w_px: Math.round(paperback.trim.w * DPI),
      trim_h_px: Math.round(paperback.trim.h * DPI),
      bleed_px: Math.round(BLEED_INCH * DPI),
      safe_px: Math.round(0.25 * DPI),
    },
  });
  fs.writeFileSync(out.paperbackHtml, paperbackHtml, "utf8");

  return { kindleHtml: out.kindleHtml, paperbackHtml: out.paperbackHtml };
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
  if (!args.book) {
    console.error(
      "Usage: tsx tools/render-cover.ts --book path/to/book.md [--blurb path] [--isbn 978...]",
    );
    process.exit(1);
  }
  renderCovers({
    bookMdPath: args.book,
    blurb: args.blurb,
    isbn: args.isbn,
    hook: args.hook,
  })
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
    })
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
