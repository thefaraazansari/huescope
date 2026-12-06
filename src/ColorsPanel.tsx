import { useEffect, useState } from "react";
import { exportPalette, hexToHSL, hexToRgb, type ExportFormat, type PaletteColor } from "../utils";
import { Card, Empty, TargetIcon } from "./ui";

declare const EyeDropper: { new (): { open(): Promise<{ sRGBHex: string }> } };

const MAX_PICKS = 10;
const exportFormats: ExportFormat[] = ["CSS", "Tailwind", "JSON"];

interface Props {
  palette: PaletteColor[];
  title: string;
  highlighted: string | null;
  onHighlight: (color: PaletteColor) => void;
  copy: (text: string, label?: string) => void;
  notify: (text: string) => void;
}

// Draws the palette as swatches with hex codes and use counts, then saves it as a PNG
async function savePaletteImage(palette: PaletteColor[], title: string) {
  await document.fonts.load('600 24px "Familjen Grotesk"');
  const columns = 4, swatchW = 260, swatchH = 150, labelH = 56, gap = 24, margin = 48, titleLine = 50;
  const rows = Math.ceil(palette.length / columns);
  const canvas = document.createElement("canvas");
  canvas.width = margin * 2 + columns * swatchW + (columns - 1) * gap;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  const font = (weight: number, size: number) => `${weight} ${size}px "Familjen Grotesk", system-ui, sans-serif`;

  // Wrap the full page title onto as many lines as it needs
  ctx.font = font(700, 40);
  const lines: string[] = [];
  for (const word of title.split(/\s+/).filter(Boolean)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= canvas.width - margin * 2) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const headerH = margin + lines.length * titleLine + 40;

  canvas.height = headerH + margin / 2 + rows * (swatchH + labelH) + (rows - 1) * gap + margin / 2;
  ctx.fillStyle = "#f4f7fc";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0b1736";
  ctx.font = font(700, 40);
  lines.forEach((line, i) => ctx.fillText(line, margin, margin + 36 + i * titleLine));
  ctx.fillStyle = "rgba(11,23,54,0.7)";
  ctx.font = font(500, 22);
  ctx.fillText(`${palette.length} colors, made with HueScope`, margin, margin + 36 + (lines.length - 1) * titleLine + 36);

  palette.forEach((entry, i) => {
    const x = margin + (i % columns) * (swatchW + gap);
    const y = headerH + margin / 2 + Math.floor(i / columns) * (swatchH + labelH + gap);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(x, y, swatchW, swatchH + labelH, 16);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, swatchW, swatchH + labelH, 16);
    ctx.clip();
    ctx.fillStyle = entry.hex;
    ctx.fillRect(x, y, swatchW, swatchH);
    ctx.restore();
    ctx.strokeStyle = "rgba(11,23,54,0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, swatchW, swatchH + labelH, 16);
    ctx.stroke();
    ctx.fillStyle = "#0b1736";
    ctx.font = font(600, 24);
    ctx.fillText(entry.hex, x + 16, y + swatchH + 37);
    ctx.fillStyle = "rgba(11,23,54,0.7)";
    ctx.font = font(500, 20);
    ctx.textAlign = "right";
    ctx.fillText(`${entry.count}×`, x + swatchW - 16, y + swatchH + 36);
    ctx.textAlign = "left";
  });

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("No image");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "huescope-palette.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const ColorsPanel = ({ palette, title, highlighted, onHighlight, copy, notify }: Props) => {
  const [color, setColor] = useState("#000000");
  const [picks, setPicks] = useState<string[]>([]);

  useEffect(() => {
    chrome.storage.local.get("picks").then(({ picks }) => {
      if (!Array.isArray(picks)) return;
      setPicks(picks);
      if (picks[0]) setColor(picks[0]);
    });
  }, []);

  const pick = async () => {
    if (!("EyeDropper" in window)) {
      notify("The color picker is not supported in this browser");
      return;
    }
    try {
      const { sRGBHex } = await new EyeDropper().open();
      setColor(sRGBHex);
      const next = [sRGBHex, ...picks.filter((p) => p !== sRGBHex)].slice(0, MAX_PICKS);
      setPicks(next);
      await chrome.storage.local.set({ picks: next });
    } catch (error) {
      // AbortError means the user pressed Escape
      if ((error as Error).name !== "AbortError") notify("Could not save the picked color");
    }
  };

  // P starts the picker. The key press counts as the user action the browser needs to open the eyedropper.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "p" || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      pick();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const rgb = hexToRgb(color);
  const hsl = hexToHSL(color);
  const formats = [
    ["Hex", color.toUpperCase()],
    ["RGB", `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`],
    ["HSL", `hsl(${hsl?.h}, ${hsl?.s}%, ${hsl?.l}%)`],
  ];

  return (
    <>
      <Card title="Color Picker">
        <div className="flex gap-3">
          <button
            onClick={pick}
            aria-label="Pick a color from the page"
            aria-keyshortcuts="P"
            className="press flex h-[104px] w-[104px] shrink-0 items-center justify-center rounded-xl shadow-inner ring-1 ring-inset ring-ink/15"
            style={{ backgroundColor: color }}
          >
              <svg
              width="25"
              height="24"
              viewBox="0 0 25 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="0.5"
                width="24"
                height="24"
                rx="12"
                fill="#0B0B0D"
                fillOpacity="0.75"
              />
              <g clipPath="url(#clip0_1474_10180)">
                <path
                  d="M14.857 5.87163C15.8984 4.83023 17.5869 4.83023 18.6283 5.87163C19.6697 6.91302 19.6697 8.60146 18.6283 9.64286L16.7425 11.5286L16.9783 11.7644C17.2387 12.0247 17.2387 12.4469 16.9783 12.7072C16.718 12.9675 16.2959 12.9675 16.0355 12.7072L15.7999 12.4715L11.6567 16.6147C11.2845 16.9869 10.8103 17.2407 10.2941 17.3439L9.12462 17.5778C8.8665 17.6295 8.62944 17.7563 8.4433 17.9425L7.78596 18.5998C7.5256 18.8601 7.1035 18.8601 6.84314 18.5998L5.90034 17.657C5.63999 17.3967 5.63999 16.9745 5.90034 16.7142L6.55768 16.0568C6.74382 15.8707 6.8707 15.6336 6.92232 15.3755L7.1562 14.2061C7.25946 13.6898 7.5132 13.2157 7.88547 12.8434L12.0286 8.7003L11.7929 8.46457C11.5325 8.20423 11.5325 7.78211 11.7929 7.52177C12.0533 7.26141 12.4753 7.26141 12.7357 7.52177L12.9713 7.75736L14.857 5.87163ZM12.9714 9.64311L8.82828 13.7863C8.64214 13.9724 8.51527 14.2095 8.46365 14.4675L8.22976 15.637C8.12651 16.1533 7.87276 16.6274 7.5005 16.9997C7.87276 16.6274 8.3469 16.3736 8.86314 16.2704L10.0326 16.0365C10.2907 15.9849 10.5278 15.858 10.7139 15.6719L14.857 11.5287L12.9714 9.64311Z"
                  fill="#FEFEFE"
                />
              </g>
              <defs>
                <clipPath id="clip0_1474_10180">
                  <rect
                    width="16"
                    height="16"
                    fill="white"
                    transform="translate(4.5 4)"
                  />
                </clipPath>
              </defs>
            </svg>
          </button>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {formats.map(([name, value]) => (
              <button
                key={name}
                onClick={() => copy(value)}
                aria-label={`Copy ${value}`}
                className="press flex min-h-8 items-center gap-2 rounded-lg px-2 text-left hover:bg-soft"
              >
                <span className="label w-7">{name}</span>
                <span className="text-xs font-medium tabular-nums tracking-tight">{value}</span>
              </button>
            ))}
          </div>
        </div>
        {picks.length > 0 && (
          <div>
            <h3 className="label mb-2">Recent picks</h3>
            <div className="flex flex-wrap gap-1.5">
              {picks.map((saved) => (
                <button
                  key={saved}
                  onClick={() => {
                    setColor(saved);
                    copy(saved.toUpperCase());
                  }}
                  aria-label={`Select and copy ${saved}`}
                  title={saved.toUpperCase()}
                  className="press h-7 w-7 rounded-full ring-1 ring-inset ring-ink/15"
                  style={{ backgroundColor: saved }}
                />
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card title="Page Palette">
        {palette.length === 0 ? (
          <Empty>No colors found. Open a web page, then press reload.</Empty>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-auto whitespace-nowrap text-xs text-ink/70">Copy as</span>
              {exportFormats.map((format) => (
                <button
                  key={format}
                  onClick={() => copy(exportPalette(palette.map((c) => c.hex), format), `${format} palette`)}
                  className="press chip"
                >
                  {format}
                </button>
              ))}
              <button onClick={() => savePaletteImage(palette, title).catch(() => notify("Could not save the image"))} className="press chip">
                Image
              </button>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-3">
              {palette.map((entry) => {
                const active = highlighted === entry.hex;
                return (
                  <li
                    key={entry.hex}
                    className={`relative overflow-hidden rounded-xl border bg-card ${active ? "border-accent ring-2 ring-accent" : "border-ink/10"}`}
                  >
                    <button onClick={() => copy(entry.hex)} aria-label={`Copy ${entry.hex}, used ${entry.count} times`} className="press block w-full focus-visible:-outline-offset-2">
                      <span className="block h-20" style={{ backgroundColor: entry.hex }} />
                      <span className="flex items-center justify-between gap-1 border-t border-ink/10 px-2.5 py-2 text-[11px] font-semibold tabular-nums">
                        {entry.hex}
                        <span className="font-medium text-ink/70">{entry.count}×</span>
                      </span>
                    </button>
                    <button
                      onClick={() => onHighlight(entry)}
                      aria-pressed={active}
                      aria-label={`Highlight ${entry.hex} on the page`}
                      title="Highlight on page"
                      className={`press absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full shadow ${active ? "bg-brand text-white" : "bg-card/90 text-ink"}`}
                    >
                      <TargetIcon />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Card>
    </>
  );
};

export default ColorsPanel;
