import fs from "node:fs";
import matter from "gray-matter";
import { z } from "zod";

export function readMd<T extends z.ZodTypeAny>(
  filePath: string,
  schema: T,
): { data: z.infer<T>; content: string; raw: string } {
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = matter(raw);
  const result = schema.safeParse(parsed.data);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".") || "<root>"}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid frontmatter in ${filePath}\n${issues}`);
  }
  return { data: result.data, content: parsed.content, raw };
}

export function writeMd(
  filePath: string,
  data: Record<string, unknown>,
  content: string,
): void {
  const out = matter.stringify(content, data);
  fs.writeFileSync(filePath, out, "utf8");
}

// ---- Schemas --------------------------------------------------------------

export const PersonaSchema = z.object({
  name: z.string(),
  slug: z.string(),
  asin: z.string().nullable().optional(),
  amazon_url: z.string().url().nullable().optional(),
  language: z.string().default("fr"),
  niche: z.string(),
  target_audience: z.string(),
  tone: z.string(),
  voice: z.string(),
  themes: z.array(z.string()).default([]),
  brand_signals: z.array(z.string()).default([]),
  recurring_patterns: z.array(z.string()).default([]),
  palette: z
    .object({
      primary: z.string().optional(),
      secondary: z.string().optional(),
      accent: z.string().optional(),
      bg: z.string().optional(),
      fg: z.string().optional(),
    })
    .optional(),
  fonts: z
    .object({
      display: z.string().optional(),
      body: z.string().optional(),
    })
    .optional(),
});

export type Persona = z.infer<typeof PersonaSchema>;

export const BookSchema = z.object({
  title: z.string(),
  subtitle: z.string().optional(),
  author: z.string(),
  persona: z.string(),
  language: z.string().default("fr"),
  status: z
    .enum(["draft", "writing", "ready", "published"])
    .default("draft"),
  trim_size: z
    .enum([
      "5x8",
      "5.06x7.81",
      "5.25x8",
      "5.5x8.5",
      "6x9",
      "6.14x9.21",
      "6.69x9.61",
      "7x10",
      "7.44x9.69",
      "7.5x9.25",
      "8x10",
      "8.25x6",
      "8.25x8.25",
      "8.5x8.5",
      "8.5x11",
    ])
    .default("5x8"),
  paper_type: z
    .enum(["bw_white", "bw_cream", "color_standard", "color_premium"])
    .default("bw_cream"),
  interior_type: z.enum(["bw", "color"]).default("bw"),
  estimated_pages: z.number().int().positive().optional(),
  target_word_count: z.number().int().positive().optional(),
  created_at: z.union([z.string(), z.date()]).optional(),
});

export type Book = z.infer<typeof BookSchema>;

export const KdpSchema = z.object({
  book: z.string(),
  language: z.string().default("fr"),
  marketplace: z.string().default("amazon.fr"),
  price_eur_kindle: z.number().positive().nullable().optional(),
  price_eur_paperback: z.number().positive().nullable().optional(),
  royalty: z.number().min(35).max(70).default(70),
  isbn_kindle: z.string().nullable().optional(),
  isbn_paperback: z.string().nullable().optional(),
  bisac_categories: z.array(z.string()).default([]),
  keywords: z.array(z.string()).max(7).default([]),
  age_range: z.string().default("adult"),
  contains_ai: z.enum(["none", "assisted", "generated"]).default("assisted"),
});

export type KdpMeta = z.infer<typeof KdpSchema>;
