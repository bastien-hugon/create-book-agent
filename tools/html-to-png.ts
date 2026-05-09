/**
 * Capture a standalone HTML cover into a PNG using Playwright (Chromium).
 *
 * Usage:
 *   tsx tools/html-to-png.ts --html covers/kindle.html --out covers/kindle.png \
 *     --width 1600 --height 2560
 *
 *   tsx tools/html-to-png.ts --html covers/paperback.html --out covers/paperback.png \
 *     --width <auto> --height <auto>   # reads dims from HTML <title>
 */

import fs from "node:fs";
import path from "node:path";

interface CaptureOptions {
  htmlPath: string;
  outPath: string;
  width: number;
  height: number;
}

export async function capture(opts: CaptureOptions): Promise<void> {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      viewport: { width: opts.width, height: opts.height },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    const fileUrl = "file://" + path.resolve(opts.htmlPath);
    await page.goto(fileUrl, { waitUntil: "networkidle" });
    await page.evaluate(() => (document as any).fonts?.ready);
    // Hide html2canvas toolbar before capture
    await page.evaluate(() => {
      document
        .querySelectorAll(".toolbar, .export-btn")
        .forEach((el) => ((el as HTMLElement).style.display = "none"));
      document.getElementById("cover")?.classList.add("no-guides");
    });
    fs.mkdirSync(path.dirname(opts.outPath), { recursive: true });
    await page.screenshot({
      path: opts.outPath,
      omitBackground: false,
      fullPage: false,
      clip: { x: 0, y: 0, width: opts.width, height: opts.height },
    });
  } finally {
    await browser.close();
  }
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
  if (!args.html || !args.out || !args.width || !args.height) {
    console.error(
      "Usage: tsx tools/html-to-png.ts --html in.html --out out.png --width 1600 --height 2560",
    );
    process.exit(1);
  }
  capture({
    htmlPath: args.html,
    outPath: args.out,
    width: Number(args.width),
    height: Number(args.height),
  })
    .then(() => console.log(`Saved ${args.out}`))
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
