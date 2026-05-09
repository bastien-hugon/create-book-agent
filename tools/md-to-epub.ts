/**
 * Render book.md -> EPUB3 via Pandoc.
 *
 * Usage:
 *   tsx tools/md-to-epub.ts path/to/book.md [--cover covers/kindle.png]
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { BookSchema, readMd } from "./lib/frontmatter.ts";
import { bookPaths, ensureDir, TEMPLATES_DIR } from "./lib/paths.ts";

interface BuildOptions {
  bookMdPath: string;
  coverImage?: string;
}

export async function buildEpub(opts: BuildOptions): Promise<{
  epubPath: string;
}> {
  const { data: book } = readMd(opts.bookMdPath, BookSchema);
  const personaSlug = book.persona;
  const bookSlug = path.basename(path.dirname(opts.bookMdPath));
  const out = bookPaths(personaSlug, bookSlug);
  ensureDir(out.output);

  const css = path.join(TEMPLATES_DIR, "epub", "style.css");

  const args: string[] = [
    opts.bookMdPath,
    "-f",
    "markdown",
    "-t",
    "epub3",
    "--toc",
    "--toc-depth=2",
    "--split-level=1",
    "--metadata",
    `title=${book.title}`,
    "--metadata",
    `author=${book.author}`,
    "--metadata",
    `lang=${book.language}`,
    "--css",
    css,
    "-o",
    out.epub,
  ];
  if (book.subtitle) args.push("--metadata", `subtitle=${book.subtitle}`);
  if (opts.coverImage && fs.existsSync(opts.coverImage)) {
    args.push("--epub-cover-image=" + opts.coverImage);
  }

  try {
    execFileSync("pandoc", args, {
      stdio: ["ignore", "inherit", "inherit"],
    });
  } catch (err) {
    throw new Error(
      "pandoc failed. Ensure pandoc is installed: brew install pandoc\n" +
        (err as Error).message,
    );
  }

  return { epubPath: out.epub };
}

// ---- CLI ------------------------------------------------------------------

function parseArgs(argv: string[]): { positional: string[]; flags: Record<string, string> } {
  const positional: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = "true";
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
  const md = positional[0];
  if (!md) {
    console.error(
      "Usage: tsx tools/md-to-epub.ts path/to/book.md [--cover covers/kindle.png]",
    );
    process.exit(1);
  }
  buildEpub({ bookMdPath: md, coverImage: flags.cover })
    .then((r) => console.log(JSON.stringify(r, null, 2)))
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
