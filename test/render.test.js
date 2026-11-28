// Automatic checks. Run them with: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { Resvg } from "@resvg/resvg-js";
import { renderSplitsPng, renderSplitsSvg, barShares, paceToSeconds, imageHeight } from "../src/render.js";

// Made-up two-mile sample
const sample = [
  { mi: "1", pace: "15:00", elev: "-", hr: "150" },
  { mi: "0.4", pace: "15:30", elev: "-", hr: "153" },
];

// Reads a PNG's width and height from its header.
function decode(png) {
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  return { width, height };
}

test("reads paces as seconds", () => {
  assert.equal(paceToSeconds("15:00"), 900);
  assert.equal(paceToSeconds("1:02:15"), 3735);
  assert.equal(paceToSeconds("-"), null);
  assert.equal(paceToSeconds(""), null);
  assert.equal(paceToSeconds("abc"), null);
});

test("fastest mile gets the full bar, slowest gets a quarter", () => {
  assert.deepEqual(barShares(sample), [1, 0.25]);
});

test("equal paces all get full bars", () => {
  const rows = [{ pace: "15:00" }, { pace: "15:00" }];
  assert.deepEqual(barShares(rows), [1, 1]);
});

test("a missing pace gets no bar and does not crash", () => {
  const rows = [{ mi: "1", pace: "14:10" }, { mi: "2", pace: "-" }, { mi: "3", pace: "15:02" }];
  assert.deepEqual(barShares(rows), [1, null, 0.25]);
  assert.doesNotThrow(() => renderSplitsPng(rows));
});

test("missing values are shown as dashes", () => {
  const svg = renderSplitsSvg([{ mi: "1", pace: "14:00", elev: null, hr: "" }]);
  const dashes = svg.match(/>-</g) || [];
  assert.equal(dashes.length, 2);
});

test("image is 2000 wide and grows 120 px per mile", () => {
  const { width, height } = decode(renderSplitsPng(sample));
  assert.equal(width, 2000);
  assert.equal(height, imageHeight(2));
  assert.equal(height, 595);
});

test("background is see-through", () => {
  const svg = renderSplitsSvg(sample);
  const pixels = new Resvg(svg, { background: "rgba(0,0,0,0)" }).render().pixels;
  assert.equal(pixels[3], 0, "top-left corner should be fully transparent");
});
