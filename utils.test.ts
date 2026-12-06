import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPalette, checkContrast, exportPalette } from "./utils.ts";

test("palette merges spellings and sorts by use", () => {
  const palette = buildPalette({
    "rgb(0, 0, 0)": 1,
    "rgb(255, 0, 0)": 2,
    "rgba(255, 0, 0, 1)": 3,
  });
  assert.deepEqual(palette.map((c) => [c.hex, c.count]), [["#FF0000", 5], ["#000000", 1]]);
});

test("contrast levels", () => {
  const check = (color: string, backgrounds: string[], large = false) =>
    checkContrast({ color, backgrounds, large, count: 1 });
  assert.equal(check("rgb(0, 0, 0)", []).ratio.toFixed(0), "21");
  assert.equal(check("rgb(119, 119, 119)", ["rgb(255, 255, 255)"]).level, "Fail");
  assert.equal(check("rgb(119, 119, 119)", ["rgb(255, 255, 255)"], true).level, "AA");
  // half-transparent black over white composites to grey
  assert.equal(check("rgb(0, 0, 0)", ["rgba(0, 0, 0, 0.5)", "rgb(255, 255, 255)"]).background, "#7F7F7F");
});

test("export formats", () => {
  assert.equal(exportPalette(["#FFF000"], "CSS"), ":root {\n  --color-1: #FFF000;\n}");
  assert.deepEqual(JSON.parse(exportPalette(["#FFF000"], "JSON")), { "color-1": "#FFF000" });
  const config = exportPalette(["#FFF000"], "Tailwind").replace("export default", "return");
  assert.equal(new Function(config)().theme.extend.colors["color-1"], "#FFF000");
});
