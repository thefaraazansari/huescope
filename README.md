# 🎨 Stylus.ui — Typography & Color Inspector Extension

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
 <img width="8" />
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
 <img width="8" />
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
 <img width="8" />
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
 <img width="8" />
[![Chrome Extension](https://img.shields.io/badge/Chrome_Extension_API-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/)

**StyleScope** is a powerful Chrome Extension that instantly inspects any webpage's design system — analyzing typography, color palettes, and font usage in real time 🎨. A live sidebar gives you a complete breakdown of every color and font used on the page, plus an instant color picker to sample any pixel on screen.

## ✨ Features

- 🖍️ **Instant Color Picker**: Sample any color anywhere on the page with a single click
- 🎨 **Full Color Palette**: Displays all colors used on the page — backgrounds, text, borders, and more
- 🔤 **Typography Inspector**: Lists every font family, font size, font weight, and line height detected
- 📐 **Live Sidebar**: Clean, non-intrusive sidebar overlaid on the current page
- ⚡ **Auto-Updates**: Automatically re-analyzes when the page content changes (via MutationObserver)
- 📋 **One-Click Copy**: Copy any HEX, RGB, or HSL color value instantly

## 📸 Screenshot

![Screenshot](./assets/screenshot.png)

## ⚙️ Installation

**1. Install dependencies**

```bash
npm install
```

**2. Build the extension**

```bash
npm run build
```

This compiles TypeScript, processes Tailwind CSS, and outputs the final extension to the `/dist` folder.

**3. Load the extension in Chrome**

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer Mode** (toggle in the top-right corner)
3. Click **"Load unpacked"**
4. Select the `/dist` folder from the project directory

**4. You're all set! 🎉**

Click the StyleScope icon in your Chrome toolbar on any webpage to open the sidebar and start inspecting.

Made with ❤️ by **Faraaz Ansari**
