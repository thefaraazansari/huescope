import { useEffect, useState } from "react";
import { Kbd } from "./ui";

const features = [
  ["Color", "Palette ranked by use, a color picker, and CSS, Tailwind and JSON export"],
  ["Font", "Font families and sizes, top three by use"],
  ["Inspect", "Click any element to read and copy its styles"],
  ["Assets", "Images and SVG icons, saved as a ZIP"],
  ["Contrast", "WCAG AA and AAA checks on text, with failing pairs highlighted on the page"],
];

// Cascade with a specimen card in front: the type sample and its colour on one card
const deck = ["#e1e8f4", "#86a5d8", "#0957d0", "#1d4f9c"];

const Landing = ({ onStart }: { onStart: () => void }) => {
  const version = chrome.runtime.getManifest?.().version;
  // The key the user actually has, which they can change at chrome://extensions/shortcuts
  const [shortcut, setShortcut] = useState("");
  useEffect(() => {
    chrome.commands?.getAll().then((commands) => setShortcut(commands.find((c) => c.name === "open-panel")?.shortcut ?? ""));
  }, []);

  return (
    <div className="flex min-h-screen w-full min-w-[320px] flex-col bg-surface font-grotesk text-ink">
      <header className="flex items-center justify-between px-6 pt-5">
        <p className="text-lg font-semibold tracking-tight">
          Hue<span className="text-accent">Scope</span>
        </p>
        {version && <p className="border border-ink/25 px-1.5 py-0.5 font-notation text-[11px] tabular-nums text-ink/70">v{version}</p>}
      </header>

      <main className="flex flex-1 flex-col px-6 pt-7">
        <figure aria-hidden className="m-0">
          <svg viewBox="0 0 320 200" className="w-full">
            <g style={{ filter: "drop-shadow(0 2px 3px rgb(0 0 0 / 0.14))" }}>
              {deck.map((fill, i) => (
                <g key={fill} className="chip-set" style={{ "--i": i * 3 } as React.CSSProperties}>
                  <rect x={(320 - (224 + i * 20)) / 2} y={[6, 28, 52, 78][i]} width={224 + i * 20} height={48 + i * 10} rx={7 + i} fill={fill} />
                </g>
              ))}
              <g className="chip-set" style={{ "--i": 20 } as React.CSSProperties}>
                <rect x="8" y="106" width="304" height="94" rx="10" fill="#143a73" />
                <text x="30" y="178" className="font-grotesk" fontSize="64" fontWeight="700" letterSpacing="-3" fill="#ffffff">Aa</text>
                <text x="290" y="154" textAnchor="end" className="font-notation" fontSize="18" fontWeight="500" fill="#ffffff">#143A73</text>
                <text x="290" y="178" textAnchor="end" className="font-notation" fontSize="10" fill="#ffffff" fillOpacity="0.8">Familjen Grotesk</text>
              </g>
            </g>
          </svg>
        </figure>

        <h1 className="mt-10 max-w-[11ch] text-[40px] font-semibold leading-[1.02] tracking-[-0.03em] [text-wrap:balance]">
          See how a page is styled.
        </h1>
        <p className="mt-3 max-w-[30ch] text-[15px] leading-relaxed text-ink/75">
          Pull color, type and assets straight from the tab in front of you.
        </p>

        <dl className="mt-5 divide-y divide-ink/15 border-y border-ink/15">
          {features.map(([name, text]) => (
            <div key={name} className="grid grid-cols-[4.5rem_1fr] gap-x-3 py-2.5">
              <dt className="text-[13px] font-semibold">{name}</dt>
              <dd className="text-[13px] leading-snug text-ink/75">{text}</dd>
            </div>
          ))}
        </dl>
      </main>

      <div className="sticky bottom-0 bg-gradient-to-t from-surface via-surface to-transparent px-6 pb-6 pt-3">
        <button
          onClick={onStart}
          className="press h-12 w-full rounded-lg pb-0.5 bg-brand text-[15px] font-semibold tracking-tight text-white hover:bg-brand-hover"
        >
          Scan this page
        </button>
        {shortcut && (
          <p className="mt-3 text-center text-xs text-ink/70">
            Open HueScope anywhere with <Kbd>{shortcut}</Kbd>
          </p>
        )}
      </div>
    </div>
  );
};

export default Landing;
