import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const REPO_ROOT = path.resolve(__dirname, "..");
const COLLECTIONS_DIR = path.join(REPO_ROOT, "collections");

interface JsonResponse { status?: number; body: unknown; }

function readMd(filePath: string): { data: any; content: string } | null {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf8");
  const m = matter(raw);
  return { data: m.data, content: m.content };
}

function listDirs(p: string): string[] {
  if (!fs.existsSync(p)) return [];
  return fs.readdirSync(p, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
}
function listFiles(p: string, ext?: string): string[] {
  if (!fs.existsSync(p)) return [];
  return fs.readdirSync(p, { withFileTypes: true })
    .filter((e) => e.isFile() && (!ext || e.name.endsWith(ext)))
    .map((e) => e.name);
}

function fileExists(p: string): boolean { return fs.existsSync(p); }

function getCollections(): JsonResponse {
  const slugs = listDirs(COLLECTIONS_DIR);
  const personas = slugs.map((slug) => {
    const personaPath = path.join(COLLECTIONS_DIR, slug, "PERSONA.md");
    const persona = readMd(personaPath);
    const ideas = listFiles(path.join(COLLECTIONS_DIR, slug, "ideas"), ".md");
    const books = listDirs(path.join(COLLECTIONS_DIR, slug, "books"));
    return {
      slug,
      hasPersona: !!persona,
      data: persona?.data ?? null,
      ideasCount: ideas.length,
      booksCount: books.length,
    };
  });
  return { body: { personas } };
}

function getCollection(slug: string): JsonResponse {
  const root = path.join(COLLECTIONS_DIR, slug);
  if (!fs.existsSync(root)) return { status: 404, body: { error: "not found" } };
  const persona = readMd(path.join(root, "PERSONA.md"));
  const ideas = listFiles(path.join(root, "ideas"), ".md").map((name) => {
    const md = readMd(path.join(root, "ideas", name));
    return { file: name, data: md?.data ?? null, content: md?.content ?? "" };
  });
  const books = listDirs(path.join(root, "books")).map((bookSlug) => {
    const bookMd = readMd(path.join(root, "books", bookSlug, "book.md"));
    return {
      slug: bookSlug,
      data: bookMd?.data ?? null,
      hasPdf: fileExists(path.join(root, "books", bookSlug, "output", "book.pdf")),
      hasEpub: fileExists(path.join(root, "books", bookSlug, "output", "book.epub")),
      hasCovers: fileExists(path.join(root, "books", bookSlug, "covers", "kindle.png")),
    };
  });
  return {
    body: {
      slug,
      persona: persona ? { data: persona.data, content: persona.content } : null,
      ideas,
      books,
    },
  };
}

function getBook(slug: string, bookSlug: string): JsonResponse {
  const root = path.join(COLLECTIONS_DIR, slug, "books", bookSlug);
  if (!fs.existsSync(root)) return { status: 404, body: { error: "not found" } };
  const book = readMd(path.join(root, "book.md"));
  const kdp = readMd(path.join(root, "kdp.md"));
  const wordCount = book ? book.content.trim().split(/\s+/).length : 0;
  return {
    body: {
      slug: bookSlug,
      personaSlug: slug,
      book: book ? { data: book.data, content: book.content, wordCount } : null,
      kdp: kdp ? { data: kdp.data, content: kdp.content } : null,
      paths: {
        bookMd: `book.md`,
        pdf: fileExists(path.join(root, "output", "book.pdf")) ? "output/book.pdf" : null,
        epub: fileExists(path.join(root, "output", "book.epub")) ? "output/book.epub" : null,
        kindleHtml: fileExists(path.join(root, "covers", "kindle.html")) ? "covers/kindle.html" : null,
        kindlePng: fileExists(path.join(root, "covers", "kindle.png")) ? "covers/kindle.png" : null,
        paperbackHtml: fileExists(path.join(root, "covers", "paperback.html")) ? "covers/paperback.html" : null,
        paperbackPng: fileExists(path.join(root, "covers", "paperback.png")) ? "covers/paperback.png" : null,
        paperbackPdf: fileExists(path.join(root, "covers", "paperback.pdf")) ? "covers/paperback.pdf" : null,
      },
    },
  };
}

function safeJoin(base: string, rel: string): string | null {
  const resolved = path.resolve(base, rel);
  if (!resolved.startsWith(base)) return null;
  return resolved;
}

function fsApiPlugin(): Plugin {
  return {
    name: "create-book-fs-api",
    configureServer(server) {
      server.middlewares.use("/api", (req, res, next) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        const p = url.pathname;

        try {
          if (p === "/collections" || p === "/collections/") {
            return sendJson(res, getCollections());
          }
          const m1 = p.match(/^\/collections\/([^/]+)\/?$/);
          if (m1) return sendJson(res, getCollection(decodeURIComponent(m1[1])));
          const m2 = p.match(/^\/collections\/([^/]+)\/books\/([^/]+)\/?$/);
          if (m2) return sendJson(res, getBook(decodeURIComponent(m2[1]), decodeURIComponent(m2[2])));

          if (p === "/file") {
            const rel = url.searchParams.get("path");
            if (!rel) return sendJson(res, { status: 400, body: { error: "path required" } });
            const abs = safeJoin(COLLECTIONS_DIR, rel);
            if (!abs || !fs.existsSync(abs)) {
              return sendJson(res, { status: 404, body: { error: "not found" } });
            }
            const ext = path.extname(abs).toLowerCase();
            const ct =
              ext === ".pdf" ? "application/pdf" :
              ext === ".epub" ? "application/epub+zip" :
              ext === ".png" ? "image/png" :
              ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" :
              ext === ".html" ? "text/html; charset=utf-8" :
              ext === ".md" ? "text/markdown; charset=utf-8" :
              "application/octet-stream";
            res.setHeader("content-type", ct);
            res.statusCode = 200;
            fs.createReadStream(abs).pipe(res);
            return;
          }

          next();
        } catch (err) {
          sendJson(res, { status: 500, body: { error: (err as Error).message } });
        }
      });
    },
  };
}

function sendJson(res: any, payload: JsonResponse): void {
  res.statusCode = payload.status ?? 200;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(payload.body));
}

export default defineConfig({
  plugins: [react(), tailwindcss(), fsApiPlugin()],
  server: {
    port: 5173,
    fs: {
      allow: [REPO_ROOT],
    },
  },
});
