/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { checkForOpacity, hexToHSL, hexToRgb } from "../utils";
import { ColorPickerIcon, ReloadIcon } from "./assets/assets";
import logo from "../src/assets/logo.svg";

interface EyeDropper {
  open(): Promise<{ sRGBHex: string }>;
}

declare const EyeDropper: {
  prototype: EyeDropper;
  new (): EyeDropper;
};

const Colors = () => {
  const [title, setTitle] = useState("");
  const [color, setColor] = useState("#000000");
  const [colorArray, setColorArray] = useState<string[]>([]);
  const [fontSizeArray, setFontSizeArray] = useState([]);
  const [fontFamilyArray, setFontFamilyArray] = useState([]);
  const [copiedItem, setCopiedItem] = useState<string | null>(null);

  const [isScan, setIsScan] = useState(false);
  const [animate, setAnimate] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedItem(text);
      setTimeout(() => setCopiedItem(null), 2000);
    });
  };

  const eyeDropper = new EyeDropper();

  const checkFgColor = () => {
    if (!("EyeDropper" in window)) {
      console.log("EyeDropper not supported");
      return;
    }

    eyeDropper
      .open()
      .then((colorSelectionResult: any) => {
        setColor(colorSelectionResult.sRGBHex);
      })
      .catch((error: any) => {
        console.error(error);
      });
  };

  const fetchColors = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      const tabId = tab?.id;
      const url = tab?.url || "";

      if (!tabId || !url.match(/^(http|https|file):/)) {
        console.warn("Cannot extract from this URL:", url);
        return;
      }

      chrome.tabs.sendMessage(tabId, { action: "COLOR" }, (response) => {
        if (chrome.runtime.lastError) {
          // console.warn("Connection failed, attempting re-injection...");
          
          chrome.scripting.executeScript(
            {
              target: { tabId },
              files: ["content.js"],
            },
            () => {
              if (chrome.runtime.lastError) {
                console.error("Injection failed:", chrome.runtime.lastError.message);
                return;
              }
              
              // Small delay to let the content script initialize its listener
              setTimeout(() => {
                chrome.tabs.sendMessage(tabId, { action: "COLOR" }, (innerResponse) => {
                  if (chrome.runtime.lastError) {
                    console.error("Retry failed:", chrome.runtime.lastError.message);
                  } else if (innerResponse) {
                    updateData(innerResponse);
                  }
                });
              }, 100);
            }
          );
        } else if (response) {
          updateData(response);
        }
      });
    });
  };

  const updateData = (response: any) => {
    setTitle(response?.title || "");
    setFontSizeArray(response?.fontSizeArray || []);
    setFontFamilyArray(response?.fontFamilyArray || []);
    
    const uniqueColors = Array.from(
      new Set([
        ...(response?.textColorArray || []),
        ...(response?.backgroundColorArray || []),
      ])
    );

    // Sort colors in desc order based on their hex representation
    uniqueColors.sort((a, b) => {
      const hexA = checkForOpacity(a);
      const hexB = checkForOpacity(b);
      return hexB.localeCompare(hexA);
    });

    setColorArray(uniqueColors);
  };

  useEffect(() => {
    if (isScan) {
      fetchColors();

      const handleTabUpdate = (_tabId: number, changeInfo: chrome.tabs.TabChangeInfo, tab: chrome.tabs.Tab) => {
        if (tab.active && changeInfo.status === "complete") {
          fetchColors();
        }
      };

      chrome.tabs.onUpdated.addListener(handleTabUpdate);

      return () => {
        chrome.tabs.onUpdated.removeListener(handleTabUpdate);
      };
    }
  }, [isScan]);

  useEffect(() => {
    setAnimate(true);
  }, []);

  if (!isScan) {
    return (
      <div className="relative flex flex-col items-center justify-center w-[360px] h-screen bg-white overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[120%] h-[40%] bg-neutral-50 rounded-[100%] blur-3xl opacity-50" />

        <div className={`flex flex-col items-center gap-8 z-10 ${animate ? "animate-fade-in" : "opacity-0"}`}>
          <div className="relative">
            <img
              src={logo}
              alt="Logo"
              className={`w-32 h-32 transition-all duration-1000 ease-in-out ${
                animate ? "animate-float" : ""
              }`}
            />
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-12 h-1 bg-neutral-200 rounded-full blur-sm opacity-50" />
          </div>

          <div className="flex flex-col items-center text-center px-6">
            <h1 
              className={`text-5xl font-bold font-montserrat tracking-tight text-neutral-900 mb-2 transition-all duration-700 delay-300 ${
                animate ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
              }`}
            >
              stylus.ui
            </h1>
            <p 
              className={`text-sm font-medium text-neutral-500 uppercase tracking-widest transition-all duration-700 delay-500 ${
                animate ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
              }`}
            >
              see • style • simplify
            </p>
          </div>

          <button
            onClick={() => setIsScan(true)}
            className={`mt-4 group relative h-12 px-8 font-semibold text-base rounded-full text-white bg-neutral-900 transition-all duration-700 delay-700 hover:bg-neutral-800 hover:scale-105 active:scale-95 shadow-xl hover:shadow-neutral-200 flex items-center gap-2 overflow-hidden ${
              animate ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            <span className="relative z-10 transition-transform duration-300">
              Let's Begin
            </span>
          </button>
        </div>

        <div 
          className={`absolute bottom-8 text-xs text-neutral-400 transition-all duration-700 delay-1000 ${
            animate ? "opacity-100" : "opacity-0"
          }`}
        >
          v1.2.5
        </div>
      </div>
    );
  }

  return (
    <div
      className='flex flex-col gap-6 w-[360px] p-4 bg-neutral-100'
    >
      <div className="flex items-center gap-3">
        <p className="flex flex-1 items-center bg-white text-neutral-800 border border-neutral-800 rounded-lg font-medium text-sm px-4 py-2">
          {title}
        </p>
        <button
          onClick={fetchColors}
          className="flex items-center justify-center h-9 w-9 bg-white text-neutral-800 border border-neutral-800 rounded-full"
        >
          {ReloadIcon}
        </button>
      </div>

      <div className="flex flex-col gap-2 p-4 bg-white border border-neutral-200 rounded-lg shadow-lg">
      <p className="text-sm font-semibold text-neutral-900">
        Now any color is yours!
      </p>
          <div className="flex gap-4">
            <div className="relative group">
              <button
                onClick={() => {
                  checkFgColor();
                }}
                className="flex items-center justify-center h-[105px] w-[120px] border border-neutral-300 rounded-lg transition-transform active:scale-95 shadow-sm hover:shadow-md"
                aria-label="Color Picker"
                style={{
                  backgroundColor: color,
                }}
              >
                {ColorPickerIcon}
              </button>
            </div>

            <div className="flex flex-col gap-2 justify-center">
              <button
                onClick={() => copyToClipboard(color.toUpperCase())}
                className="flex gap-2 items-center hover:bg-neutral-50 p-1 rounded transition-colors group text-left"
              >
                <p className="text-sm w-7 text-neutral-800 font-semibold">Hex</p>
                <span className="w-fit bg-neutral-200 text-neutral-800 font-medium rounded-lg text-center px-2.5 py-1.5 text-xs group-hover:bg-neutral-300 transition-colors">
                  {color.toUpperCase()}
                </span>
              </button>

              <button
                onClick={() =>
                  copyToClipboard(
                    `rgb(${hexToRgb(color)?.r}, ${hexToRgb(color)?.g}, ${
                      hexToRgb(color)?.b
                    })`
                  )
                }
                className="flex gap-2 items-center hover:bg-neutral-50 p-1 rounded transition-colors group text-left"
              >
                <p className="text-sm w-7 text-neutral-800 font-semibold">RGB</p>
                <span className="w-fit bg-neutral-200 text-neutral-800 font-medium rounded-lg text-center px-2.5 py-1.5 text-xs group-hover:bg-neutral-300 transition-colors">
                  {`(${hexToRgb(color)?.r}, ${hexToRgb(color)?.g}, ${
                    hexToRgb(color)?.b
                  })`}
                </span>
              </button>

              <button
                onClick={() =>
                  copyToClipboard(
                    `hsl(${hexToHSL(color)?.h}, ${hexToHSL(color)?.h}%, ${
                      hexToHSL(color)?.l
                    }%)`
                  )
                }
                className="flex gap-2 items-center hover:bg-neutral-50 p-1 rounded transition-colors group text-left"
              >
                <p className="text-sm w-7 text-neutral-800 font-semibold">HSL</p>
                <span className="w-fit bg-neutral-200 text-neutral-800 font-medium rounded-lg text-center px-2.5 py-1.5 text-xs group-hover:bg-neutral-300 transition-colors">
                  {`(${hexToHSL(color)?.h}, ${hexToHSL(color)?.h}%, ${
                    hexToHSL(color)?.l
                  }%)`}
                </span>
              </button>
            </div>
          </div>
      </div>


      {fontSizeArray?.length > 0 && (
        <div className="flex flex-col gap-3 p-4 bg-white rounded-lg border border-neutral-200 shadow-lg">
          <p className="text-sm text-neutral-800 font-semibold">Font Sizes</p>
          <div className="flex flex-wrap gap-2 text-xs" role="list">
            {fontSizeArray.map((fontSize) => (
              <div
                key={fontSize}
                className="font-medium rounded-lg text-center py-1.5 px-3 transition-all duration-300 bg-neutral-800 text-white"
                role="listitem"
              >
                {fontSize}
              </div>
            ))}
          </div>
        </div>
      )}

      {fontFamilyArray?.length > 0 && (
        <div className="flex flex-col gap-3 p-4 bg-white rounded-lg border border-neutral-200 shadow-lg">
          <p className="text-sm text-neutral-800 font-semibold">Font Families</p>
          <div className="flex flex-wrap gap-2 text-xs" role="list">
            {fontFamilyArray.map((fontFamily) => (
              <div
                key={fontFamily}
                className="font-medium text-md rounded-lg text-center py-1.5 px-3 transition-all duration-300 bg-neutral-800 text-white"
                role="listitem"
                style={{ fontFamily: fontFamily }}
              >
                {fontFamily}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-lg">
        <p className="text-sm text-neutral-900 font-semibold px-4">Color Palette</p>

        {colorArray?.length > 0 && (
            <div className="flex flex-wrap justify-center gap-6" role="list">
              {colorArray.map((color) => (
                <button
                  key={color}
                  onClick={() => copyToClipboard(checkForOpacity(color).toUpperCase())}
                  className="group flex flex-col w-[140px] h-[98px] gap-[2px] shadow-sm hover:shadow-lg items-center border border-neutral-300 rounded-lg transition-all active:scale-95"
                  role="listitem"
                >
                  <div
                    className="h-[70px] w-full rounded-lg rounded-b-none"
                    style={{
                      backgroundColor: color,
                      border: `1px solid ${color}`,
                      borderBottom: `1px solid #e5e7eb`,
                    }}
                  ></div>
                  <p className="w-full text-center text-xs rounded-lg rounded-t-none bg-white text-neutral-950 p-1 group-hover:bg-neutral-50 transition-colors">
                    {checkForOpacity(color).toUpperCase()}
                  </p>
                </button>
              ))}
            </div>
        )}
      </div>

      {/* Copy Notification Toast */}
      {copiedItem && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 animate-fade-in-up bg-neutral-900 text-white px-4 py-2 rounded-full text-sm font-medium shadow-2xl z-50 flex items-center gap-2">
          Copied: {copiedItem}
        </div>
      )}

      <p className="text-center mt-4">
        Made with ❤️ by{" "}
        <a
          href="https://github.com/thefaraazansari"
          target="_blank"
          className="font-semibold underline"
        >
          Faraaz Ansari
        </a>
      </p>
    </div>
  );
};

export default Colors;
