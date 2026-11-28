// Draws a Chasing Splits graphic from a list of splits.
//
// Each split looks like: { mi: "1", pace: "15:00", elev: "-19", hr: "150" }
// Any value that is missing (null, undefined, "" or "-") is shown as "-".
//
// The design follows the original recipe exactly:
//   - transparent background, 2000 px wide, 355 + 120 px per row tall
//   - DejaVu Sans Mono: 44 px gray headings, 48 px dark data
//   - mint green bars: fastest mile gets the full bar, slowest gets a quarter

import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const FONT_FILE = fileURLToPath(new URL("../fonts/DejaVuSansMono.ttf", import.meta.url));

// Every measurement from the recipe lives here, so the look can be tweaked in one place.
export const DESIGN = {
  width: 2000,
  baseHeight: 355,
  rowHeight: 120,
  font: "DejaVu Sans Mono",
  heading: { size: 44, color: "#777777", y: 160 },
  data: { size: 48, color: "#303030" },
  rule: { y: 210, x1: 58, x2: 1940, width: 2, color: "#DADADA" },
  firstRowY: 282,
  columns: {
    mi: { x: 58, align: "left", label: "MI" },
    pace: { x: 230, align: "left", label: "PACE" },
    elev: { x: 1738, align: "right", label: "ELEV" },
    hr: { x: 1940, align: "right", label: "HR" },
  },
  bar: { x: 449, maxLength: 1083, height: 56, radius: 10, color: "#00FA9A", minShare: 0.25 },
};

// DejaVu Sans Mono's letters sit 0.3465 of the font size below their vertical middle.
// This lets each line of text be centered on its row, the same way the original did it.
const MIDDLE_TO_BASELINE = 0.3465;

export function isMissing(value) {
  return value === null || value === undefined || String(value).trim() === "" || String(value).trim() === "-";
}

function show(value) {
  return isMissing(value) ? "-" : String(value).trim();
}

// "15:00" -> 900 seconds. Also handles "1:02:15". Returns null if it can't be read.
export function paceToSeconds(pace) {
  if (isMissing(pace)) return null;
  const parts = String(pace).trim().split(":");
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  return parts.reduce((total, part) => total * 60 + Number(part), 0);
}

// How long each bar should be, as a share of the full bar (0.25 to 1), or null for no bar.
export function barShares(rows) {
  const seconds = rows.map((row) => paceToSeconds(row.pace));
  const known = seconds.filter((s) => s !== null);
  if (known.length === 0) return seconds.map(() => null);
  const fastest = Math.min(...known);
  const slowest = Math.max(...known);
  const { minShare } = DESIGN.bar;
  return seconds.map((s) => {
    if (s === null) return null;
    if (slowest === fastest) return 1;
    return minShare + (1 - minShare) * (slowest - s) / (slowest - fastest);
  });
}

function escapeText(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function textElement(x, middleY, value, style, align) {
  const baseline = middleY + MIDDLE_TO_BASELINE * style.size;
  const anchor = align === "right" ? "end" : "start";
  return `<text x="${x}" y="${baseline.toFixed(2)}" font-family="${DESIGN.font}" font-size="${style.size}" fill="${style.color}" text-anchor="${anchor}">${escapeText(value)}</text>`;
}

export function imageHeight(rowCount) {
  return DESIGN.baseHeight + DESIGN.rowHeight * rowCount;
}

// Builds the graphic as an SVG (a text description of the drawing).
export function renderSplitsSvg(rows) {
  const { width, heading, data, rule, columns, bar } = DESIGN;
  const height = imageHeight(rows.length);
  const shares = barShares(rows);
  const parts = [];

  for (const column of Object.values(columns)) {
    parts.push(textElement(column.x, heading.y, column.label, heading, column.align));
  }
  parts.push(`<rect x="${rule.x1}" y="${rule.y - rule.width / 2}" width="${rule.x2 - rule.x1}" height="${rule.width}" fill="${rule.color}"/>`);

  rows.forEach((row, i) => {
    const y = DESIGN.firstRowY + DESIGN.rowHeight * i;
    for (const [key, column] of Object.entries(columns)) {
      parts.push(textElement(column.x, y, show(row[key]), data, column.align));
    }
    if (shares[i] !== null) {
      const length = (bar.maxLength * shares[i]).toFixed(2);
      parts.push(`<rect x="${bar.x}" y="${y - bar.height / 2}" width="${length}" height="${bar.height}" rx="${bar.radius}" ry="${bar.radius}" fill="${bar.color}"/>`);
    }
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${parts.join("")}</svg>`;
}

// Turns the drawing into a PNG with a transparent background. Returns the PNG file's bytes.
export function renderSplitsPng(rows) {
  const svg = renderSplitsSvg(rows);
  const resvg = new Resvg(svg, {
    background: "rgba(0, 0, 0, 0)",
    font: { fontFiles: [FONT_FILE], loadSystemFonts: false, defaultFontFamily: DESIGN.font },
  });
  return resvg.render().asPng();
}
