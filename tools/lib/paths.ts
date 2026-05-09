import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const REPO_ROOT = path.resolve(__dirname, "..", "..");
export const COLLECTIONS_DIR = path.join(REPO_ROOT, "collections");
export const TEMPLATES_DIR = path.join(REPO_ROOT, "templates");

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[‘’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface PersonaPaths {
  root: string;
  persona: string;
  ideas: string;
  books: string;
}

export function personaPaths(slugOrName: string): PersonaPaths {
  const dir = path.join(COLLECTIONS_DIR, slugOrName);
  return {
    root: dir,
    persona: path.join(dir, "PERSONA.md"),
    ideas: path.join(dir, "ideas"),
    books: path.join(dir, "books"),
  };
}

export interface BookPaths {
  root: string;
  bookMd: string;
  kdpMd: string;
  covers: string;
  output: string;
  kindleHtml: string;
  kindlePng: string;
  paperbackHtml: string;
  paperbackPng: string;
  paperbackPdf: string;
  pdf: string;
  epub: string;
}

export function bookPaths(personaSlug: string, bookSlug: string): BookPaths {
  const root = path.join(
    COLLECTIONS_DIR,
    personaSlug,
    "books",
    bookSlug,
  );
  return {
    root,
    bookMd: path.join(root, "book.md"),
    kdpMd: path.join(root, "kdp.md"),
    covers: path.join(root, "covers"),
    output: path.join(root, "output"),
    kindleHtml: path.join(root, "covers", "kindle.html"),
    kindlePng: path.join(root, "covers", "kindle.png"),
    paperbackHtml: path.join(root, "covers", "paperback.html"),
    paperbackPng: path.join(root, "covers", "paperback.png"),
    paperbackPdf: path.join(root, "covers", "paperback.pdf"),
    pdf: path.join(root, "output", "book.pdf"),
    epub: path.join(root, "output", "book.epub"),
  };
}

export function ensureDir(p: string): void {
  fs.mkdirSync(p, { recursive: true });
}

export function listDirs(p: string): string[] {
  if (!fs.existsSync(p)) return [];
  return fs
    .readdirSync(p, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);
}

export function listFiles(p: string, ext?: string): string[] {
  if (!fs.existsSync(p)) return [];
  return fs
    .readdirSync(p, { withFileTypes: true })
    .filter((e) => e.isFile() && (!ext || e.name.endsWith(ext)))
    .map((e) => e.name);
}
