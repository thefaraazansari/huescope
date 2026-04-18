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
