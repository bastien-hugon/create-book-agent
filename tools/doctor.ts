/**
 * Diagnostic: verify all binary dependencies are available.
 *   - pandoc (required for PDF + EPUB)
 *   - playwright/chromium (required for PDF + cover PNG)
 *   - pdfinfo (optional, used to count pages)
 */

import { execFileSync } from "node:child_process";

interface Check {
  name: string;
  required: boolean;
  ok: boolean;
  details: string;
}

function checkBinary(bin: string, args: string[] = ["--version"]): { ok: boolean; details: string } {
  try {
    const out = execFileSync(bin, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { ok: true, details: out.split("\n")[0] };
  } catch (err) {
    return { ok: false, details: (err as Error).message };
  }
}

async function checkChromium(): Promise<{ ok: boolean; details: string }> {
  try {
    const { chromium } = await import("playwright");
    const exec = chromium.executablePath();
    if (!exec) {
      return {
        ok: false,
        details: "Chromium not installed — run: npm run playwright:install",
      };
    }
    return { ok: true, details: exec };
  } catch (err) {
    return { ok: false, details: (err as Error).message };
  }
}

async function main(): Promise<void> {
  const checks: Check[] = [];

  const pandoc = checkBinary("pandoc");
  checks.push({ name: "pandoc", required: true, ...pandoc });

  const chromium = await checkChromium();
  checks.push({ name: "playwright chromium", required: true, ...chromium });

  const pdfinfo = checkBinary("pdfinfo", ["-v"]);
  checks.push({ name: "pdfinfo (optional)", required: false, ...pdfinfo });

  let failed = false;
  for (const c of checks) {
    const status = c.ok ? "OK " : c.required ? "FAIL" : "warn";
    console.log(`[${status}] ${c.name}: ${c.details.replace(/\n/g, " ")}`);
    if (!c.ok && c.required) failed = true;
  }
  if (failed) {
    console.error("\nSome required dependencies are missing.");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
