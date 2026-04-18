function isElementVisible(element) {
  const style = window.getComputedStyle(element);
  return (
    style.display !== "none" &&
    style.visibility !== "hidden" &&
    style.opacity !== "0"
  );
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
    .flatMap((font) => font.replace(/"/g, "").split(","))
    .map((font) => font.trim())
    .filter((font) => {
      const key = font.toLowerCase();
      if (uniqueSet.has(key)) return false;
      uniqueSet.add(key);
      return true;
    })
    .sort((a, b) => a.length - b.length);
}

function extractColors() {
  const elements = document.getElementsByTagName("*");
  const colorPairs = new Map();

  let textColorArray = [];
  let backgroundColorArray = [];
  let fontSizeArray = [];
  let fontFamilyArray = [];
  let colorPairsArray = [];

  for (let element of elements) {
    if (!isElementVisible(element)) continue;

    const style = window.getComputedStyle(element);
    const { color, backgroundColor, fontSize, fontWeight, fontFamily } = style;

    if (
      color !== "rgba(0, 0, 0, 0)" &&
      color !== "transparent" &&
      backgroundColor !== "rgba(0, 0, 0, 0)" &&
      backgroundColor !== "transparent"
    ) {
      const key = `${color}|${backgroundColor}`;
      if (!colorPairs.has(key)) {
        colorPairs.set(key, { color, backgroundColor, fontSize, fontWeight });
      }

      textColorArray.push(color);
      backgroundColorArray.push(backgroundColor);
      fontSizeArray.push(fontSize);
      fontFamilyArray.push(fontFamily);
    }
  }

  textColorArray = Array.from(new Set(textColorArray));
  backgroundColorArray = Array.from(new Set(backgroundColorArray));
  fontSizeArray = sortPixelValues(Array.from(new Set(fontSizeArray)));
  fontFamilyArray = formatFontFamilies(fontFamilyArray);

  colorPairs.forEach((value) => {
    colorPairsArray.push(value);
  });

  return {
    title: document.title,
    colorPairsArray,
    textColorArray,
    fontSizeArray,
    fontFamilyArray,
    backgroundColorArray,
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "COLOR") {
    sendResponse(extractColors());
  }
});
