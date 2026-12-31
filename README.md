<div align="center">

<img src="public/favicon.svg" alt="" width="72">

# HueScope

**Read how any web page is styled, right from the side panel.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/chrome-manifest%20v3-4285f4)](public/manifest.json)
[![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06b6d4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)](https://vitejs.dev)

</div>

HueScope is a Chrome side-panel extension for designers and front-end developers. Open any site, press **Scan this page**, and read how it is styled: the color palette ranked by use, the fonts and sizes, and the images and SVG icons. Pick a color or inspect an element to get exact values, then copy them as CSS, Tailwind or JSON. It reads the page locally and sends nothing anywhere.

## Features

- 🎨 **Color palette** ranked by use, with copy and export as an image, CSS, Tailwind or JSON
- 💧 **Color picker** to pick any color on the page, with HEX, RGB and HSL
- 🔤 **Fonts** used on the page, with the top three by share of text, and their sizes
- 🔍 **Inspect** any element to read its styles and box model, and copy them as CSS
- 🖼️ **Assets**: Preview the page's images and SVG icons, filter them, and download one or all as a ZIP
- 🔄 **Live updates**: The panel re-scans on its own when the page changes
- ⌨️ **Shortcuts**: `Alt+Shift+H` opens the panel, and `P` starts the color picker
- 📍 **Highlight on page**: Jump to the first element that uses a color

<table>
  <tr>
    <td align="center" valign="top">
      <img src="docs/previews/landing.png" alt="HueScope landing screen with the feature list and the Scan this page button" width="260"><br>
      🏠 Landing screen
    </td>
    <td align="center" valign="top">
      <img src="docs/previews/colors.png" alt="Colors tab with the color picker and the page palette after a scan" width="260"><br>
      🎨 Colors tab
    </td>
    <td align="center" valign="top">
      <img src="docs/previews/font.png" alt="Font tab listing the font families and sizes found on the page" width="260"><br>
      🔤 Font tab
    </td>
  </tr>
  <tr>
    <td align="center" valign="top">
      <img src="docs/previews/inspect.png" alt="Inspect tab showing the computed styles of a clicked heading" width="260"><br>
      🔍 Inspect tab
    </td>
    <td align="center" valign="top">
      <img src="docs/previews/assets.png" alt="Assets tab with the images and SVG icons found on the page" width="260"><br>
      🖼️ Assets tab
    </td>
  </tr>
</table>

## Tech Stack

![Stack](https://skillicons.dev/icons?i=react,ts,vite,tailwind,chrome)

| Role | Tech |
| --- | --- |
| UI | React 18, Tailwind CSS 3 |
| Extension | Chrome Manifest V3, side panel, content script |
| Tooling | TypeScript, Vite, ESLint, pnpm |

## How It Works

The side panel injects a content script into the active tab, which reads the page's styles and sends them back to be shown, all inside your browser.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/architecture-dark.png">
  <img src="docs/architecture.png" alt="Architecture: the React side panel injects and messages content.js, which reads the active tab. The service worker opens the panel and turns it off on restricted pages. Vite builds the extension into dist/.">
</picture>

## Try it out

No clone or build needed:

1. **[Download HueScope-v1.2.6.zip](https://github.com/thefaraazansari/huescope/raw/main/HueScope-v1.2.6.zip)** and unzip it.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the unzipped folder.
3. Open any web page, click the HueScope icon, then press **Scan this page**.

## Quick Start

1. Clone the repo and enter it:

```sh
git clone https://github.com/thefaraazansari/huescope.git
cd huescope
```

2. Install dependencies and build:

```sh
pnpm i && pnpm build
```

3. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the `dist/` folder.

4. Open any web page, click the HueScope icon to open the side panel, then press **Scan this page**.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the Vite dev server |
| `pnpm build` | Type-check and build into `dist/` |
| `pnpm lint` | Lint with ESLint |
| `pnpm test` | Run the unit tests |

After changing code, run `pnpm build` and press reload on the extension in `chrome://extensions`.

## Permissions

| Permission | Why |
| --- | --- |
| `sidePanel` | Show HueScope beside the page |
| `activeTab`, `tabs` | Find the tab to scan and read its title and icon |
| `scripting`| Read computed styles and draw highlights on the page |
| `storage` | Remember your recent color picks |

## License

[MIT](LICENSE) © 2026 Faraaz Ansari

---

<div align="center">⭐ Star the repo if HueScope saved you a trip to DevTools · Made with ❤️ by <a href="https://github.com/thefaraazansari">Faraaz Ansari</a></div>
