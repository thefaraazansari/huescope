import { useState } from "react";
import { checkContrast, pairKey, type ColorPair } from "../utils";
import type { Asset, Inspected, Scan, Sides } from "./page";
import { Card, Empty, TargetIcon } from "./ui";

type Copy = (text: string, label?: string) => void;

interface TypeProps {
  scan: Scan | null;
  copy: Copy;
  highlighted: string | null;
  onHighlight: (family: string) => void;
}

export const TypePanel = ({ scan, copy, highlighted, onHighlight }: TypeProps) => (
  <>
    {scan && scan.fontUsage.length > 0 && (
      <Card title="Most Used">
        <ul className="flex flex-col gap-3">
          {scan.fontUsage.map(({ family, percent }) => (
            <li key={family}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-semibold" style={{ fontFamily: family }}>{family}</span>
                <span className="text-xs font-medium tabular-nums text-ink/70">{percent}%</span>
              </div>
              <div role="img" aria-label={`${family}, ${percent}% of the text`} className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/[0.08]">
                <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    )}
    {[
      { title: "Font Families", items: scan?.fontFamilyArray ?? [], family: true },
      { title: "Font Sizes", items: scan?.fontSizeArray ?? [], family: false },
    ].map(({ title, items, family }) => (
      <Card key={title} title={title}>
        {items.length === 0 ? (
          <Empty>No text found. Open a web page, then press reload.</Empty>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {items.map((item) => (
              <li key={item} className="flex max-w-full items-center rounded-full bg-soft">
                <button
                  onClick={() => copy(item)}
                  aria-label={`Copy ${item}`}
                  className={`press min-h-7 break-words rounded-full py-1.5 pl-3 text-xs font-medium text-accent hover:bg-soft-hover ${family ? "pr-1.5" : "pr-3"}`}
                  style={family ? { fontFamily: item } : undefined}
                >
                  {item}
                </button>
                {family && (
                  <button
                    onClick={() => onHighlight(item)}
                    aria-pressed={highlighted === `font:${item}`}
                    aria-label={`Highlight ${item} on the page`}
                    title="Highlight on page"
                    className={`press mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${highlighted === `font:${item}` ? "bg-brand text-white" : "text-accent hover:bg-soft-hover"}`}
                  >
                    <TargetIcon />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    ))}
  </>
);

interface InspectProps {
  inspecting: boolean;
  element: Inspected | null;
  onToggle: () => void;
  copy: Copy;
}

export const InspectPanel = ({ inspecting, element, onToggle, copy }: InspectProps) => (
  <>
    <Card title="Element Inspector">
      <button onClick={onToggle} aria-pressed={inspecting} className="press h-10 rounded-lg bg-brand pb-0.5 text-sm font-semibold text-white hover:bg-brand-hover">
        {inspecting ? "Cancel inspecting" : "Inspect an element"}
      </button>
      {inspecting ? (
        <Empty>Hover over the page and click an element. Press Escape on the page to cancel.</Empty>
      ) : element ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 break-all font-mono text-xs font-semibold">{element.name}</p>
            <button onClick={() => copy(element.css, "CSS")} className="press chip shrink-0">Copy CSS</button>
          </div>
          <BoxModel box={element.box} />
          <dl className="divide-y divide-ink/10">
            {element.properties.map(([name, value]) => (
              <div key={name} className="flex items-start gap-2">
                <dt className="w-20 shrink-0 py-2 text-xs text-ink/70">{name}</dt>
                <dd className="min-w-0 flex-1">
                  <button onClick={() => copy(value)} aria-label={`Copy ${name} ${value}`} className="press w-full break-words rounded-md px-1.5 py-2 text-left text-xs font-medium hover:bg-soft">
                    {value}
                  </button>
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <Empty>See the font, color and spacing of anything on the page.</Empty>
      )}
    </Card>

  </>
);

// Margin, border, padding and content as nested boxes, the way DevTools draws them
const BoxModel = ({ box }: { box: Inspected["box"] }) => {
  const layers: { name: string; sides: Sides; className: string }[] = [
    { name: "margin", sides: box.margin, className: "bg-soft" },
    { name: "border", sides: box.border, className: "bg-soft-hover" },
    { name: "padding", sides: box.padding, className: "bg-accent/30" },
  ];
  // Four numbers around a labeled box, with the next layer inside it
  const layer = (index: number) => {
    if (index === layers.length) {
      return (
        <div className="rounded bg-accent px-2 py-1.5 text-center text-[11px] font-semibold tabular-nums text-white">
          {box.width} × {box.height}
        </div>
      );
    }
    const { name, sides, className } = layers[index];
    return (
      <div className={`rounded-lg p-1.5 ${className}`}>
        <div className="mb-1.5 flex items-center justify-between px-1 text-[10px] tabular-nums text-ink/70">
          <span className="font-semibold uppercase tracking-wider">{name}</span>
          <span>{sides[0]}</span>
          <span className="w-6" />
        </div>
        <div className="flex items-center gap-1">
          <span className="w-5 text-center text-[10px] tabular-nums text-ink/70">{sides[3]}</span>
          <div className="min-w-0 flex-1">{layer(index + 1)}</div>
          <span className="w-5 text-center text-[10px] tabular-nums text-ink/70">{sides[1]}</span>
        </div>
        <p className="mt-1.5 text-center text-[10px] tabular-nums text-ink/70">{sides[2]}</p>
      </div>
    );
  };
  return (
    <div role="img" aria-label={`Box model: margin ${box.margin.join(" ")}, border ${box.border.join(" ")}, padding ${box.padding.join(" ")}, content ${box.width} by ${box.height}`}>
      {layer(0)}
    </div>
  );
};

const PREVIEW = 8;

export const ContrastPanel = ({ pairs, highlighted, onHighlight }: { pairs: ColorPair[]; highlighted: string | null; onHighlight: (pair: ColorPair) => void }) => {
  const [all, setAll] = useState(false);
  const results = pairs.map((pair) => ({ pair, ...checkContrast(pair) })).sort((a, b) => a.ratio - b.ratio);
  const failing = results.filter((r) => r.level === "Fail").length;

  return (
    <Card title="Contrast (WCAG)">
      {results.length === 0 ? (
        <Empty>No text on a solid background found.</Empty>
      ) : (
        <>
          <p className="text-sm font-semibold">
            {failing === 0 ? `All ${results.length} pairs pass WCAG Level AA` : `${failing} of ${results.length} pairs fail WCAG Level AA`}
          </p>
          <Empty>Lowest contrast first. Text over images or gradients is not checked.</Empty>
          <ul className="flex flex-col gap-2">
            {(all ? results : results.slice(0, PREVIEW)).map(({ pair, ratio, level, text, background }, i) => (
              <li key={i}>
                <button
                  onClick={() => onHighlight(pair)}
                  aria-pressed={highlighted === pairKey(pair)}
                  aria-label={`${level}, ratio ${ratio.toFixed(2)}, ${text} on ${background}. Highlight on the page`}
                  className={`press flex w-full items-center gap-3 rounded-xl border p-2 text-left hover:bg-soft ${highlighted === pairKey(pair) ? "border-accent ring-2 ring-accent" : "border-ink/10"}`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-ink/10 text-base font-semibold" style={{ color: text, backgroundColor: background }}>Aa</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold tabular-nums">{ratio.toFixed(2)}:1</span>
                    <span className="block truncate text-[11px] tabular-nums text-ink/70">{text} on {background}</span>
                    <span className="block text-[11px] text-ink/70">{pair.count}× {pair.large ? "Large" : "Normal"} text</span>
                  </span>
                  <span className={`rounded-full px-2 pb-[5px] pt-[3px] text-[11px] font-semibold ${level === "Fail" ? "bg-[#b3261e] text-white" : "bg-[#146c2e] text-white"}`}>{level}</span>
                </button>
              </li>
            ))}
          </ul>
          {results.length > PREVIEW && (
            <button onClick={() => setAll(!all)} className="press chip self-center">
              {all ? "Show fewer" : `Show all ${results.length}`}
            </button>
          )}
        </>
      )}
    </Card>
  );
};

const assetFilters = ["All", "Images", "SVGs"] as const;

interface AssetsProps {
  assets: Asset[];
  onDownload: (url: string, index: number) => void;
  onDownloadAll: (assets: Asset[]) => Promise<void>;
}

export const AssetsPanel = ({ assets, onDownload, onDownloadAll }: AssetsProps) => {
  const [filter, setFilter] = useState<(typeof assetFilters)[number]>("All");
  const [busy, setBusy] = useState(false);
  const shown = assets.filter((a) => filter === "All" || (filter === "SVGs") === (a.type === "svg"));

  return (
    <Card title="Images & SVGs" action={assets.length > 0 && <span className="text-[11px] tabular-nums text-ink/70">{shown.length} of {assets.length}</span>}>
      {assets.length === 0 ? (
        <Empty>No images or inline SVGs found on this page.</Empty>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            <div role="group" aria-label="Filter assets" className="mr-auto flex gap-1.5">
              {assetFilters.map((name) => (
                <button
                  key={name}
                  onClick={() => setFilter(name)}
                  aria-pressed={filter === name}
                  className={`press chip ${filter === name ? "!bg-brand !text-white" : ""}`}
                >
                  {name}
                </button>
              ))}
            </div>
            <button
              disabled={busy || shown.length === 0}
              onClick={async () => {
                setBusy(true);
                await onDownloadAll(shown);
                setBusy(false);
              }}
              className="press chip disabled:opacity-60"
            >
              {busy ? "Zipping…" : "Download ZIP"}
            </button>
          </div>
          {shown.length === 0 ? (
            <Empty>No {filter === "SVGs" ? "SVGs" : "images"} on this page.</Empty>
          ) : (
            <ul className="grid grid-cols-3 gap-2">
              {shown.map((asset) => {
                const i = assets.indexOf(asset);
                return (
                  <li key={asset.url}>
                    <button onClick={() => onDownload(asset.url, i)} aria-label={`Download ${asset.type} ${i + 1}, ${asset.width} by ${asset.height}`} className="press block w-full overflow-hidden rounded-xl border border-ink/10 hover:shadow-md">
                      <span className="checkerboard flex h-20 items-center justify-center p-2">
                        <img src={asset.url} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
                      </span>
                      <span className="block border-t border-ink/10 py-1.5 text-[10px] font-medium uppercase tabular-nums text-ink/70">
                        {asset.type === "svg" ? "svg" : "img"} · {asset.width}×{asset.height}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </Card>
  );
};
