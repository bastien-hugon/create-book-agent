/**
 * KDP cover calculator.
 *
 * Computes spine width and total cover dimensions for an Amazon KDP paperback,
 * matching the official tool: https://kdp.amazon.com/fr_FR/cover-calculator
 *
 * Usage as a module:
 *   import { computePaperbackCover } from "./kdp-cover-calculator.ts";
 *   const dims = computePaperbackCover({ trim: "5x8", paper: "bw_cream", pages: 180 });
 *
 * Usage as a CLI:
 *   tsx tools/kdp-cover-calculator.ts --trim 5x8 --paper bw_cream --pages 180
 *   tsx tools/kdp-cover-calculator.ts --book collections/<slug>/books/<book>/book.md --pages 180
 */

import {
  BLEED_INCH,
  DPI,
  KINDLE_COVER,
  SPINE_PER_PAGE,
  TRIM_SIZES,
  type PaperKey,
  type TrimSizeKey,
} from "./lib/trim-sizes.ts";
import { BookSchema, readMd } from "./lib/frontmatter.ts";

export interface PaperbackCoverInput {
  trim: TrimSizeKey;
  paper: PaperKey;
  pages: number;
}

export interface PaperbackCoverDims {
  trim: { w: number; h: number };
  paper: PaperKey;
  pages: number;
  spine_w_in: number;
  cover_w_in: number;
  cover_h_in: number;
  spine_w_px: number;
  cover_w_px: number;
  cover_h_px: number;
  bleed_in: number;
  dpi: number;
  /** offset in inches from left edge of cover to the start of the spine */
  spine_left_in: number;
  /** offset in inches from left edge of cover to the start of the front cover */
  front_left_in: number;
}

export function computePaperbackCover(
  input: PaperbackCoverInput,
): PaperbackCoverDims {
  const trim = TRIM_SIZES[input.trim];
  if (!trim) throw new Error(`Unknown trim size: ${input.trim}`);
  if (input.pages < 24 || input.pages > 828) {
    throw new Error(
      `KDP page count must be between 24 and 828 (got ${input.pages}).`,
    );
  }
  const spinePerPage = SPINE_PER_PAGE[input.paper];
  if (spinePerPage == null) {
    throw new Error(`Unknown paper key: ${input.paper}`);
  }

  const spine_w_in = round4(input.pages * spinePerPage);
  const cover_w_in = round4(trim.w * 2 + spine_w_in + BLEED_INCH * 2);
  const cover_h_in = round4(trim.h + BLEED_INCH * 2);
  const spine_left_in = round4(BLEED_INCH + trim.w);
  const front_left_in = round4(spine_left_in + spine_w_in);

  return {
    trim,
    paper: input.paper,
    pages: input.pages,
    spine_w_in,
    cover_w_in,
    cover_h_in,
    spine_w_px: Math.round(spine_w_in * DPI),
    cover_w_px: Math.round(cover_w_in * DPI),
    cover_h_px: Math.round(cover_h_in * DPI),
    bleed_in: BLEED_INCH,
    dpi: DPI,
    spine_left_in,
    front_left_in,
  };
}

export interface KindleCoverDims {
  width_px: number;
  height_px: number;
  ratio: number;
  format_recommendation: "JPEG" | "TIFF";
}

export function computeKindleCover(): KindleCoverDims {
  return {
    width_px: KINDLE_COVER.recommendedWidthPx,
    height_px: KINDLE_COVER.recommendedHeightPx,
    ratio: KINDLE_COVER.ratio,
    format_recommendation: "JPEG",
  };
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

// ---- CLI ------------------------------------------------------------------

function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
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

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  let trim: TrimSizeKey | undefined = args.trim as TrimSizeKey;
  let paper: PaperKey | undefined = args.paper as PaperKey;
  let pages: number | undefined = args.pages
    ? Number(args.pages)
    : undefined;

  if (args.book) {
    const { data } = readMd(args.book, BookSchema);
    trim ??= data.trim_size as TrimSizeKey;
    paper ??= data.paper_type as PaperKey;
    pages ??= data.estimated_pages;
  }

  if (!trim || !paper || !pages) {
    console.error(
      "Usage:\n" +
        "  tsx tools/kdp-cover-calculator.ts --trim 5x8 --paper bw_cream --pages 180\n" +
        "  tsx tools/kdp-cover-calculator.ts --book path/to/book.md [--pages N]\n" +
        "\n" +
        "Trim sizes: " +
        Object.keys(TRIM_SIZES).join(", ") +
        "\nPapers: " +
        Object.keys(SPINE_PER_PAGE).join(", "),
    );
    process.exit(1);
  }

  const paperback = computePaperbackCover({ trim, paper, pages });
  const kindle = computeKindleCover();

  console.log(JSON.stringify({ paperback, kindle }, null, 2));
}

const isDirectRun = import.meta.url === `file://${process.argv[1]}`;
if (isDirectRun) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
