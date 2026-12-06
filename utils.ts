export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  hex = hex.replace(/^#/, "");

  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((h) => h + h)
      .join("");
  }

  const bigint = parseInt(hex, 16);
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  };
}

export function rgbaToHex(rgba: string): string {
  // Computed styles can be oklch(), lab(), color() etc; let canvas convert them
  if (!rgba.startsWith("rgb")) {
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.fillStyle = rgba;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    rgba = `rgba(${r}, ${g}, ${b}, ${a / 255})`;
  }
  const rgbaValues = rgba.match(/\d+(\.\d+)?/g);
  if (rgbaValues) {
    const r = parseInt(rgbaValues[0]);
    const g = parseInt(rgbaValues[1]);
    const b = parseInt(rgbaValues[2]);
    const a = rgbaValues[3] ? Math.round(parseFloat(rgbaValues[3]) * 255) : 255;
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}${a
      .toString(16)
      .padStart(2, "0")}`;
  }
  return "";
}

export function hexToHSL(
  hex: string
): { h: number; s: number; l: number } | null {
  // Ensure the hex is in the right format
  hex = hex.replace(/^#/, "");
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");
  }

  if (hex.length !== 6) return null;

  // Convert hex to RGB
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  // Find the max and min values to get lightness
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0,
    s = 0,
    l = (max + min) / 2;

  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    switch (max) {
      case r:
        h = (g - b) / delta + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / delta + 2;
        break;
      case b:
        h = (r - g) / delta + 4;
        break;
    }
    h = Math.round(h * 60);
  }

  s = Math.round(s * 100);
  l = Math.round(l * 100);

  return { h, s, l };
}

export const checkForOpacity = (color: string) => {
  let hexColor = rgbaToHex(color);
  if (hexColor.endsWith("ff")) {
    hexColor = hexColor.slice(0, -2);
  }
  return hexColor;
};

export interface PaletteColor {
  hex: string;
  raw: string[];
  count: number;
}

export interface ColorPair {
  color: string;
  backgrounds: string[];
  large: boolean;
  count: number;
}

// Identifies a pair so the page script can find the same elements again
export const pairKey = ({ color, backgrounds, large }: ColorPair) => `${color}|${backgrounds.join("|")}|${large}`;

// Merges different CSS spellings of one color, most used first
export function buildPalette(counts: Record<string, number>): PaletteColor[] {
  const byHex = new Map<string, PaletteColor>();
  for (const [raw, count] of Object.entries(counts)) {
    const hex = checkForOpacity(raw).toUpperCase();
    const entry = byHex.get(hex) ?? { hex, raw: [], count: 0 };
    entry.raw.push(raw);
    entry.count += count;
    byHex.set(hex, entry);
  }
  return Array.from(byHex.values()).sort(
    (a, b) => b.count - a.count || a.hex.localeCompare(b.hex)
  );
}

type Rgb = [number, number, number];

function composite(color: string, under: Rgb): Rgb {
  const hex = rgbaToHex(color);
  const [r, g, b, a] = [1, 3, 5, 7].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const alpha = a / 255;
  return [r, g, b].map((v, i) => v * alpha + under[i] * (1 - alpha)) as Rgb;
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const toHex = (rgb: Rgb) =>
  `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

export function checkContrast({ color, backgrounds, large }: ColorPair) {
  const background = backgrounds.reduceRight<Rgb>(
    (under, layer) => composite(layer, under),
    [255, 255, 255]
  );
  const text = composite(color, background);
  const [low, high] = [luminance(text), luminance(background)].sort((a, b) => a - b);
  const ratio = (high + 0.05) / (low + 0.05);
  const level =
    ratio >= (large ? 4.5 : 7) ? "AAA" : ratio >= (large ? 3 : 4.5) ? "AA" : "Fail";
  return { ratio, level, text: toHex(text), background: toHex(background) };
}

export type ExportFormat = "CSS" | "Tailwind" | "JSON";

export function exportPalette(hexes: string[], format: ExportFormat): string {
  const entries = hexes.map((hex, i) => [`color-${i + 1}`, hex]);
  if (format === "CSS") {
    return `:root {\n${entries.map(([n, v]) => `  --${n}: ${v};`).join("\n")}\n}`;
  }
  const object = JSON.stringify(Object.fromEntries(entries), null, 2);
  if (format === "JSON") return object;
  const colors = object.replace(/\n/g, "\n      ");
  return `export default {\n  theme: {\n    extend: {\n      colors: ${colors},\n    },\n  },\n};`;
}
