import type { ColorPair } from "../utils";
import { createZip } from "./zip";

export interface Asset {
  type: "image" | "svg";
  url: string;
  width: number;
  height: number;
}

export interface Scan {
  title: string;
  colorCounts: Record<string, number>;
  colorPairs: ColorPair[];
  fontSizeArray: string[];
  fontUsage: { family: string; percent: number }[];
  fontFamilyArray: string[];
  assets: Asset[];
}

// Top, right, bottom, left in px
export type Sides = [number, number, number, number];

export interface Inspected {
  name: string;
  box: { margin: Sides; border: Sides; padding: Sides; width: number; height: number };
  css: string;
  properties: [string, string][];
}

export const activeTab = async () =>
  (await chrome.tabs.query({ active: true, currentWindow: true }))[0];

// Sends to the page, injecting the content script first if the tab has none
export async function sendToTab<T>(tabId: number, message: object): Promise<T> {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch {
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
    return await chrome.tabs.sendMessage(tabId, message);
  }
}

async function fetchAsset(url: string, index: number) {
  const response = await fetch(url, { credentials: "omit" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const blob = await response.blob();
  const last = url.startsWith("data:") ? "" : new URL(url).pathname.split("/").pop();
  let name = (last || `asset-${index + 1}`).replace(/[^\w.-]/g, "_").slice(-80);
  const extension = blob.type.split("/")[1]?.split(/[+;]/)[0];
  if (!/\.\w{2,5}$/.test(name) && extension) name += `.${extension}`;
  return { blob, name };
}

function saveBlob(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export async function downloadAsset(url: string, index: number) {
  const { blob, name } = await fetchAsset(url, index);
  saveBlob(blob, name);
}

// Bundles the assets into one ZIP and returns how many could not be fetched
export async function downloadAssetsZip(urls: string[]) {
  const files: { name: string; data: Uint8Array<ArrayBuffer> }[] = [];
  const used = new Set<string>();
  for (const [index, url] of urls.entries()) {
    try {
      const { blob, name } = await fetchAsset(url, index);
      // Two files can share a name, which would overwrite one inside the ZIP
      let unique = name;
      for (let n = 2; used.has(unique); n++) unique = name.replace(/(\.\w+)?$/, `-${n}$1`);
      used.add(unique);
      files.push({ name: unique, data: new Uint8Array(await blob.arrayBuffer()) });
    } catch {
      // Counted as missing below
    }
  }
  if (files.length > 0) saveBlob(createZip(files), "huescope-assets.zip");
  return { saved: files.length, missed: urls.length - files.length };
}
