// Wrapped so a second injection can replace the first without redeclaration errors
(() => {
  window.__huescopeCleanup?.();

  const OVERLAY_ID = "__huescope_overlay";
  const STYLE_ID = "__huescope_style";
  const HIGHLIGHT_ATTR = "data-huescope-highlight";
  const MAX_ASSETS = 60;
  const MAX_SVG_LENGTH = 50000;

  function isElementVisible(element) {
    // Also catches elements hidden by an ancestor
    return element.checkVisibility({
      checkOpacity: true,
      checkVisibilityCSS: true,
    });
  }

  function hasText(element) {
    return (
      element.matches("input, textarea, select") ||
      Array.from(element.childNodes).some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()
      )
    );
  }

  // Characters of text this element draws itself, not counting its children
  function ownTextLength(element) {
    let length = 0;
    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) length += node.textContent.trim().length;
    }
    return length;
  }

  // The first family in a font stack is the one the browser tries to draw with
  function primaryFamily(fontFamily) {
    return fontFamily.split(",")[0].replace(/["']/g, "").trim();
  }

  function isTransparent(color) {
    return color === "transparent" || /^rgba\(.*, 0\)$|\/ 0\)$/.test(color);
  }

  function sortPixelValues(pixelValues) {
    return pixelValues
      .map((value) => parseFloat(value))
      .sort((a, b) => a - b)
      .map((value) =>
        Number.isInteger(value) ? `${value}px` : `${value.toFixed(2)}px`
      );
  }

  function formatFontFamilies(fontArray) {
    const uniqueSet = new Set();

    return fontArray
      // Only the first family of each stack: the rest are fallbacks the page may never draw with
      .map(primaryFamily)
      .filter((font) => {
        const key = font.toLowerCase();
        if (uniqueSet.has(key)) return false;
        uniqueSet.add(key);
        return true;
      })
      .sort((a, b) => a.length - b.length);
  }

  // Background colors from the element upwards, ending at the first opaque one.
  // Returns null over images or gradients, where contrast cannot be computed.
  // shortcut: ignores overlapping siblings and element opacity, sample pixels if that matters
  function backgroundLayers(element) {
    const layers = [];
    for (let node = element; node; node = node.parentElement) {
      const { backgroundColor, backgroundImage } = window.getComputedStyle(node);
      if (backgroundImage !== "none") return null;
      if (isTransparent(backgroundColor)) continue;
      layers.push(backgroundColor);
      const opaque =
        !backgroundColor.includes("/") && !backgroundColor.startsWith("rgba");
      if (opaque) break;
    }
    return layers;
  }

  function serializeSvg(svg) {
    const rect = svg.getBoundingClientRect();
    // shortcut: sprite icons (<use>) are skipped, inline the referenced symbol if needed
    if (!rect.width || !rect.height || svg.querySelector("use")) return null;
    const clone = svg.cloneNode(true);
    clone.setAttribute("width", Math.round(rect.width));
    clone.setAttribute("height", Math.round(rect.height));
    clone.style.color = window.getComputedStyle(svg).color;
    const markup = new XMLSerializer().serializeToString(clone);
    return markup.length > MAX_SVG_LENGTH ? null : markup;
  }

  function extractAssets() {
    const assets = new Map();
    for (const image of document.images) {
      const url = image.currentSrc || image.src;
      if (!/^(https?:|file:|data:image\/)/.test(url)) continue;
      assets.set(url, {
        type: "image",
        url,
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
    }
    for (const svg of document.querySelectorAll("svg")) {
      if (svg.parentElement?.closest("svg")) continue;
      const markup = serializeSvg(svg);
      if (!markup) continue;
      const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
      const { width, height } = svg.getBoundingClientRect();
      assets.set(url, {
        type: "svg",
        url,
        width: Math.round(width),
        height: Math.round(height),
      });
    }
    return Array.from(assets.values()).slice(0, MAX_ASSETS);
  }

  // Text color, backgrounds and size class of an element, or null when it has no checkable text
  function contrastPair(element) {
    if (!hasText(element)) return null;
    const { color, fontSize, fontWeight } = window.getComputedStyle(element);
    if (isTransparent(color)) return null;
    const backgrounds = backgroundLayers(element);
    if (!backgrounds) return null;
    const large =
      parseFloat(fontSize) >= 24 ||
      (parseFloat(fontSize) >= 18.66 && Number(fontWeight) >= 700);
    return { color, backgrounds, large, key: `${color}|${backgrounds.join("|")}|${large}` };
  }

  function extractColors() {
    const colorCounts = {};
    const pairs = new Map();
    const fontSizes = new Set();
    const fontFamilies = new Set();
    const fontChars = new Map();
    const count = (color) => (colorCounts[color] = (colorCounts[color] || 0) + 1);

    for (const element of document.getElementsByTagName("*")) {
      if (element.id === OVERLAY_ID || !isElementVisible(element)) continue;

      const style = window.getComputedStyle(element);
      const { color, backgroundColor, fontSize, fontFamily } = style;

      if (!isTransparent(backgroundColor)) count(backgroundColor);

      if (!hasText(element)) continue;

      fontSizes.add(fontSize);
      fontFamilies.add(fontFamily);
      // The first family in the stack is the one the browser tries to draw with
      const primary = primaryFamily(fontFamily);
      fontChars.set(primary, (fontChars.get(primary) || 0) + ownTextLength(element));
      if (isTransparent(color)) continue;
      count(color);

      const found = contrastPair(element);
      if (!found) continue;
      const pair = pairs.get(found.key) || { color: found.color, backgrounds: found.backgrounds, large: found.large, count: 0 };
      pair.count += 1;
      pairs.set(found.key, pair);
    }

    const totalChars = Array.from(fontChars.values()).reduce((sum, n) => sum + n, 0);
    const fontUsage = Array.from(fontChars, ([family, chars]) => ({ family, percent: Math.round((chars / totalChars) * 100) }))
      .filter((font) => font.percent > 0)
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 3);

    return {
      title: document.title,
      colorCounts,
      colorPairs: Array.from(pairs.values()),
      fontSizeArray: sortPixelValues(Array.from(fontSizes)),
      fontUsage,
      fontFamilyArray: formatFontFamilies(Array.from(fontFamilies)),
      assets: extractAssets(),
    };
  }

  function clearHighlight() {
    document
      .querySelectorAll(`[${HIGHLIGHT_ATTR}]`)
      .forEach((element) => element.removeAttribute(HIGHLIGHT_ATTR));
    document.getElementById(STYLE_ID)?.remove();
  }

  function highlight(colors) {
    const wanted = new Set(colors);
    return outline((element) => {
      const style = window.getComputedStyle(element);
      return (
        wanted.has(style.backgroundColor) ||
        (hasText(element) && wanted.has(style.color))
      );
    });
  }

  function highlightPair(key) {
    return outline((element) => contrastPair(element)?.key === key);
  }

  function highlightFont(family) {
    return outline((element) => hasText(element) && primaryFamily(window.getComputedStyle(element).fontFamily) === family);
  }

  function outline(isMatch) {
    clearHighlight();
    const matches = Array.from(document.getElementsByTagName("*")).filter(
      (element) =>
        element.id !== OVERLAY_ID && isElementVisible(element) && isMatch(element)
    );
    const sheet = document.createElement("style");
    sheet.id = STYLE_ID;
    sheet.textContent = `[${HIGHLIGHT_ATTR}]{outline:2px dashed #ff2d55!important;outline-offset:2px!important}`;
    document.documentElement.append(sheet);
    matches.forEach((element) => element.setAttribute(HIGHLIGHT_ATTR, ""));
    // html/body often match a background color; scroll to the first real element instead
    const target =
      matches.find((el) => el !== document.body && el !== document.documentElement) ?? matches[0];
    target?.scrollIntoView({ block: "center", inline: "nearest" });
    return { count: matches.length };
  }

  function describe(element) {
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const classes = Array.from(element.classList).slice(0, 3);
    const name =
      element.tagName.toLowerCase() +
      (element.id ? `#${element.id}` : "") +
      classes.map((name) => `.${name}`).join("");
    const cssProperties = ["font-family", "font-size", "font-weight", "line-height", "letter-spacing", "color", "background-color", "margin", "padding", "border-radius"];
    const sides = (prefix, suffix = "") => ["Top", "Right", "Bottom", "Left"].map((side) => Math.round(parseFloat(style[`${prefix}${side}${suffix}`]) || 0));
    const margin = sides("margin");
    const border = sides("border", "Width");
    const padding = sides("padding");
    return {
      name,
      box: {
        margin,
        border,
        padding,
        width: Math.max(0, Math.round(rect.width - border[1] - border[3] - padding[1] - padding[3])),
        height: Math.max(0, Math.round(rect.height - border[0] - border[2] - padding[0] - padding[2])),
      },
      css: `${name} {\n${cssProperties.map((property) => `  ${property}: ${style.getPropertyValue(property)};`).join("\n")}\n}`,
      properties: [
        ["Size", `${Math.round(rect.width)} × ${Math.round(rect.height)}`],
        ["Font", style.fontFamily],
        ["Font size", style.fontSize],
        ["Weight", style.fontWeight],
        ["Line height", style.lineHeight],
        ["Tracking", style.letterSpacing],
        ["Color", style.color],
        ["Background", style.backgroundColor],
        ["Margin", style.margin],
        ["Padding", style.padding],
        ["Radius", style.borderRadius],
      ],
    };
  }

  let stopInspect = null;

  function startInspect() {
    stopInspect?.();
    const box = document.createElement("div");
    box.id = OVERLAY_ID;
    box.style.cssText =
      "position:fixed;pointer-events:none;z-index:2147483647;border:2px solid #0957d0;background:rgba(9,87,208,.12);border-radius:3px;display:none";
    document.documentElement.append(box);

    const swallow = (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const move = (event) => {
      const rect = event.target.getBoundingClientRect();
      Object.assign(box.style, {
        display: "block",
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      });
    };
    const pick = (event) => {
      swallow(event);
      const element = describe(event.target);
      stopInspect();
      chrome.runtime.sendMessage({ action: "INSPECTED", element });
    };
    const key = (event) => {
      if (event.key !== "Escape") return;
      swallow(event);
      stopInspect();
      chrome.runtime.sendMessage({ action: "INSPECTED", element: null });
    };
    const listeners = [
      ["mousemove", move],
      ["click", pick],
      ["keydown", key],
      ...["pointerdown", "pointerup", "mousedown", "mouseup"].map((type) => [
        type,
        swallow,
      ]),
    ];
    listeners.forEach(([type, fn]) => window.addEventListener(type, fn, true));

    stopInspect = () => {
      listeners.forEach(([type, fn]) =>
        window.removeEventListener(type, fn, true)
      );
      box.remove();
      stopInspect = null;
    };
  }

  // Tells the panel when the page changes after a scan, so single-page apps stay current
  let observer = null;
  let changeTimer = 0;
  let lastNotice = 0;
  function watchPage() {
    if (observer) return;
    const ours = (node) => node.nodeType === Node.ELEMENT_NODE && (node.id === OVERLAY_ID || node.id === STYLE_ID);
    observer = new MutationObserver((mutations) => {
      // Skip HueScope's own overlay and style tag (highlight outlines use another attribute, which is not watched)
      const real = mutations.some((m) => m.type === "attributes" || ![...m.addedNodes, ...m.removedNodes].every(ours));
      if (!real) return;
      window.clearTimeout(changeTimer);
      // Wait for the page to settle, and send at most one notice every 3 seconds
      const wait = Math.max(1000, lastNotice + 3000 - Date.now());
      changeTimer = window.setTimeout(() => {
        lastNotice = Date.now();
        Promise.resolve(chrome.runtime.sendMessage({ action: "PAGE_CHANGED" })).catch(() => {});
      }, wait);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  const onMessage = (message, sender, sendResponse) => {
    if (message.action === "COLOR") {
      sendResponse(extractColors());
      watchPage();
    }
    else if (message.action === "HIGHLIGHT") sendResponse(highlight(message.colors));
    else if (message.action === "HIGHLIGHT_FONT") sendResponse(highlightFont(message.family));
    else if (message.action === "HIGHLIGHT_PAIR") sendResponse(highlightPair(message.key));
    else if (message.action === "CLEAR_HIGHLIGHT") {
      clearHighlight();
      sendResponse({});
    } else if (message.action === "INSPECT_START") {
      startInspect();
      sendResponse({});
    } else if (message.action === "INSPECT_STOP") {
      stopInspect?.();
      sendResponse({});
    }
  };
  chrome.runtime.onMessage.addListener(onMessage);

  window.__huescopeCleanup = () => {
    observer?.disconnect();
    window.clearTimeout(changeTimer);
    stopInspect?.();
    clearHighlight();
    try {
      chrome.runtime.onMessage.removeListener(onMessage);
    } catch {
      // The previous extension context is already gone
    }
  };
})();
