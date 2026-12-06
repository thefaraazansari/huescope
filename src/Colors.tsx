import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildPalette, pairKey } from "../utils";
import ColorsPanel from "./ColorsPanel";
import Landing from "./Landing";
import { activeTab, downloadAsset, downloadAssetsZip, sendToTab, type Asset, type Inspected, type Scan } from "./page";
import { AssetsPanel, ContrastPanel, InspectPanel, TypePanel } from "./panels";

const views = ["Colors", "Font", "Inspect", "Assets", "Contrast"] as const;
type View = (typeof views)[number];

const Colors = () => {
  const [isScan, setIsScan] = useState(false);
  const [view, setView] = useState<View>("Colors");
  const [scan, setScan] = useState<Scan | null>(null);
  const [status, setStatus] = useState("Scanning…");
  const [favicon, setFavicon] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [element, setElement] = useState<Inspected | null>(null);

  const toastTimer = useRef<number>();
  const latestScan = useRef(0);
  const highlightTab = useRef<number | null>(null);
  const inspectTab = useRef<number | null>(null);

  const notify = useCallback((text: string) => {
    setToast(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2000);
  }, []);

  const copy = (text: string, label = text) => {
    navigator.clipboard
      .writeText(text)
      .then(() => notify(`Copied ${label}`))
      .catch(() => notify("Could not copy"));
  };

  // Removes highlight and inspector overlays from whichever tab has them
  const resetPageTools = useCallback(() => {
    const clear = (tabId: number | null, action: string) => {
      // The tab may be closed or navigated, which already removed the overlay
      if (tabId !== null) chrome.tabs.sendMessage(tabId, { action }).catch(() => {});
    };
    clear(highlightTab.current, "CLEAR_HIGHLIGHT");
    clear(inspectTab.current, "INSPECT_STOP");
    highlightTab.current = inspectTab.current = null;
    setHighlighted(null);
    setInspecting(false);
  }, []);

  const rescan = useCallback(async () => {
    const id = ++latestScan.current;
    try {
      const tab = await activeTab();
      if (!tab?.id || !/^(https?|file):/.test(tab.url ?? "")) throw new Error(`Unsupported URL: ${tab?.url}`);
      const result = await sendToTab<Scan>(tab.id, { action: "COLOR" });
      // A newer scan (tab switch) wins over a slow older one
      if (id !== latestScan.current) return;
      setScan(result);
      setStatus(result.title || tab.url || "");
      setFavicon(tab.favIconUrl || null);
    } catch (error) {
      console.warn(error);
      if (id !== latestScan.current) return;
      setScan(null);
      setStatus("Cannot read this page");
      setFavicon(null);
    }
  }, []);

  useEffect(() => {
    if (!isScan) return;
    rescan();

    const switched = () => {
      resetPageTools();
      setElement(null);
      rescan();
    };
    const updated = (tabId: number, change: chrome.tabs.TabChangeInfo, tab: chrome.tabs.Tab) => {
      if (!tab.active || change.status !== "complete") return;
      if (tabId === highlightTab.current || tabId === inspectTab.current) resetPageTools();
      rescan();
    };
    const message = (data: { action?: string; element?: Inspected | null }, sender: chrome.runtime.MessageSender) => {
      // The page changed after a scan, for example a single-page app moved to a new view
      if (data.action === "PAGE_CHANGED" && sender.tab?.active) rescan();
      if (data.action !== "INSPECTED" || sender.tab?.id !== inspectTab.current) return;
      inspectTab.current = null;
      setInspecting(false);
      if (data.element) setElement(data.element);
    };

    chrome.tabs.onActivated.addListener(switched);
    chrome.tabs.onUpdated.addListener(updated);
    chrome.runtime.onMessage.addListener(message);
    return () => {
      chrome.tabs.onActivated.removeListener(switched);
      chrome.tabs.onUpdated.removeListener(updated);
      chrome.runtime.onMessage.removeListener(message);
    };
  }, [isScan, rescan, resetPageTools]);

  // id marks the active card; message tells the page what to outline
  const toggleHighlight = async (id: string, message: object) => {
    const wasActive = highlighted === id;
    resetPageTools();
    if (wasActive) return;
    try {
      const tabId = (await activeTab())?.id;
      if (!tabId) throw new Error("No active tab");
      const { count } = await sendToTab<{ count: number }>(tabId, message);
      highlightTab.current = tabId;
      setHighlighted(id);
      notify(`Highlighted ${count} element${count === 1 ? "" : "s"}`);
    } catch {
      notify("Cannot highlight on this page");
    }
  };

  const toggleInspect = async () => {
    const wasInspecting = inspecting;
    resetPageTools();
    if (wasInspecting) return;
    try {
      const tabId = (await activeTab())?.id;
      if (!tabId) throw new Error("No active tab");
      inspectTab.current = tabId;
      await sendToTab(tabId, { action: "INSPECT_START" });
      setInspecting(true);
    } catch {
      inspectTab.current = null;
      notify("Cannot inspect this page");
    }
  };

  const downloadAll = async (list: Asset[]) => {
    const { saved, missed } = await downloadAssetsZip(list.map((asset) => asset.url));
    notify(saved === 0 ? "Could not download these files" : missed ? `Saved ${saved} files, ${missed} could not be fetched` : `Saved ${saved} files`);
  };

  const palette = useMemo(() => buildPalette(scan?.colorCounts ?? {}), [scan]);

  // Tab switch or leaving the landing starts at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, isScan]);

  if (!isScan) return <Landing onStart={() => setIsScan(true)} />;

  return (
    <div className="flex min-h-screen w-full min-w-[320px] flex-col">
      <header className="material sticky top-0 z-40 border-b border-ink/10 px-4 pb-3 pt-3">
        <div className="flex items-center gap-3">
          {favicon && <img src={favicon} alt="" onError={() => setFavicon(null)} className="h-7 w-7 shrink-0 rounded" />}
          <h1 className="min-w-0 flex-1 truncate text-sm font-semibold" title={status}>{status}</h1>
          <button onClick={rescan} aria-label="Reload" className="press flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-soft text-accent hover:bg-soft-hover">
              <svg
              xmlns="http://www.w3.org/2000/svg"
              height="20px"
              viewBox="0 -960 960 960"
              width="20px"
              fill="currentColor"
            >
              <path d="M480-160q-134 0-227-93t-93-227q0-134 93-227t227-93q69 0 132 28.5T720-690v-110h80v280H520v-80h168q-32-56-87.5-88T480-720q-100 0-170 70t-70 170q0 100 70 170t170 70q77 0 139-44t87-116h84q-28 106-114 173t-196 67Z" />
            </svg>
          </button>
        </div>
        <nav
          role="tablist"
          aria-label="Sections"
          className="mt-3 flex rounded-full bg-ink/[0.06] p-0.5"
          onKeyDown={(e) => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            const next = e.key === "Home" ? 0 : e.key === "End" ? views.length - 1 : step && (views.indexOf(view) + step + views.length) % views.length;
            if (next === undefined) return;
            e.preventDefault();
            setView(views[next]);
            e.currentTarget.querySelectorAll("button")[next].focus();
          }}
        >
          {views.map((name) => (
            <button
              key={name}
              role="tab"
              onClick={() => setView(name)}
              aria-selected={view === name}
              tabIndex={view === name ? 0 : -1}
              className={`press h-8 flex-1 rounded-full pb-0.5 text-xs font-semibold ${view === name ? "bg-card text-ink shadow-sm" : "text-ink/70 hover:text-ink"}`}
            >
              {name}
            </button>
          ))}
        </nav>
      </header>

      <main key={view} className="flex flex-1 animate-fade-in flex-col gap-3 p-4">
        {view === "Colors" && <ColorsPanel palette={palette} title={status} highlighted={highlighted} onHighlight={(color) => toggleHighlight(color.hex, { action: "HIGHLIGHT", colors: color.raw })} copy={copy} notify={notify} />}
        {view === "Font" && <TypePanel scan={scan} copy={copy} highlighted={highlighted} onHighlight={(family) => toggleHighlight(`font:${family}`, { action: "HIGHLIGHT_FONT", family })} />}
        {view === "Inspect" && <InspectPanel inspecting={inspecting} element={element} onToggle={toggleInspect} copy={copy} />}
        {view === "Contrast" && <ContrastPanel pairs={scan?.colorPairs ?? []} highlighted={highlighted} onHighlight={(pair) => toggleHighlight(pairKey(pair), { action: "HIGHLIGHT_PAIR", key: pairKey(pair) })} />}
        {view === "Assets" && <AssetsPanel assets={scan?.assets ?? []} onDownload={(url, i) => downloadAsset(url, i).catch(() => notify("Could not download this file"))} onDownloadAll={downloadAll} />}
      </main>

      {/* Live region stays mounted so screen readers announce messages */}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        {toast && (
          <div className="animate-fade-in-up max-w-full truncate rounded-full bg-ink/90 px-4 py-2 text-sm font-medium text-surface shadow-2xl backdrop-blur-xl">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
};

export default Colors;
