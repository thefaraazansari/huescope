import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPalette, exportPalette } from "./utils.ts";

test("palette merges spellings and sorts by use", () => {
  const palette = buildPalette({
    "rgb(0, 0, 0)": 1,
    "rgb(255, 0, 0)": 2,
    "rgba(255, 0, 0, 1)": 3,
  });
  assert.deepEqual(palette.map((c) => [c.hex, c.count]), [["#FF0000", 5], ["#000000", 1]]);
});

test("export formats", () => {
  assert.equal(exportPalette(["#FFF000"], "CSS"), ":root {\n  --color-1: #FFF000;\n}");
  assert.deepEqual(JSON.parse(exportPalette(["#FFF000"], "JSON")), { "color-1": "#FFF000" });
  const config = exportPalette(["#FFF000"], "Tailwind").replace("export default", "return");
  assert.equal(new Function(config)().theme.extend.colors["color-1"], "#FFF000");
});
