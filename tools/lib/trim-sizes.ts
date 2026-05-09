/**
 * Amazon KDP cover calculator constants.
 * Source: https://kdp.amazon.com/en_US/help/topic/G201953020 (verified 2026-05).
 */

export const BLEED_INCH = 0.125;
export const DPI = 300;

export type PaperKey =
  | "bw_white"
  | "bw_cream"
  | "color_standard"
  | "color_premium";

export const SPINE_PER_PAGE: Record<PaperKey, number> = {
  bw_white: 0.002252,
  bw_cream: 0.0025,
  color_standard: 0.002252,
  color_premium: 0.002347,
};

export type TrimSizeKey =
  | "5x8"
  | "5.06x7.81"
  | "5.25x8"
  | "5.5x8.5"
  | "6x9"
  | "6.14x9.21"
  | "6.69x9.61"
  | "7x10"
  | "7.44x9.69"
  | "7.5x9.25"
  | "8x10"
  | "8.25x6"
  | "8.25x8.25"
  | "8.5x8.5"
  | "8.5x11";

export interface TrimSize {
  w: number;
  h: number;
}

export const TRIM_SIZES: Record<TrimSizeKey, TrimSize> = {
  "5x8": { w: 5, h: 8 },
  "5.06x7.81": { w: 5.06, h: 7.81 },
  "5.25x8": { w: 5.25, h: 8 },
  "5.5x8.5": { w: 5.5, h: 8.5 },
  "6x9": { w: 6, h: 9 },
  "6.14x9.21": { w: 6.14, h: 9.21 },
  "6.69x9.61": { w: 6.69, h: 9.61 },
  "7x10": { w: 7, h: 10 },
  "7.44x9.69": { w: 7.44, h: 9.69 },
  "7.5x9.25": { w: 7.5, h: 9.25 },
  "8x10": { w: 8, h: 10 },
  "8.25x6": { w: 8.25, h: 6 },
  "8.25x8.25": { w: 8.25, h: 8.25 },
  "8.5x8.5": { w: 8.5, h: 8.5 },
  "8.5x11": { w: 8.5, h: 11 },
};

/**
 * KDP minimum gutter (inside margin) by total page count.
 * https://kdp.amazon.com/en_US/help/topic/G201834180
 */
export function minGutterInch(pages: number): number {
  if (pages <= 150) return 0.375;
  if (pages <= 300) return 0.5;
  if (pages <= 500) return 0.625;
  if (pages <= 700) return 0.75;
  return 0.875;
}

/**
 * Outer margin recommendation (top/bottom/outside) for KDP paperback interior.
 * Bleed adds 0.125" per outside edge if your interior includes images flush to edge.
 */
export const DEFAULT_OUTER_MARGIN_INCH = 0.5;

/**
 * Kindle eBook cover constants.
 * https://kdp.amazon.com/en_US/help/topic/G200645690
 */
export const KINDLE_COVER = {
  recommendedWidthPx: 1600,
  recommendedHeightPx: 2560,
  minShortEdgePx: 1000,
  maxLongEdgePx: 10000,
  ratio: 1.6, // height / width
  formats: ["JPEG", "TIFF"] as const,
  maxSizeMB: 50,
};
