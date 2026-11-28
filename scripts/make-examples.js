// Makes sample graphics in the examples/ folder.
// Run it with: npm run examples

import { writeFileSync, mkdirSync } from "node:fs";
import { renderSplitsPng } from "../src/render.js";

const examples = {
  // Run #14 from Chasing Splits (Nov 17, 2026), an indoor run with no elevation
  "run-14": [
    { mi: "1", pace: "16:33", elev: "-", hr: "146" },
    { mi: "0.3", pace: "17:05", elev: "-", hr: "147" },
  ],
  // Made-up outdoor run with elevation and a short final mile
  "sample-outdoor": [
    { mi: "1", pace: "13:41", elev: "-19", hr: "147" },
    { mi: "2", pace: "17:32", elev: "41", hr: "149" },
    { mi: "3", pace: "14:58", elev: "6", hr: "151" },
    { mi: "0.42", pace: "15:47", elev: "-35", hr: "154" },
  ],
  // Made-up run where the watch lost heart rate on one mile and pace on another
  "sample-missing-data": [
    { mi: "1", pace: "14:10", elev: "12", hr: "148" },
    { mi: "2", pace: "-", elev: "-4", hr: "150" },
    { mi: "3", pace: "15:02", elev: "8", hr: null },
  ],
};

const outDir = new URL("../examples/", import.meta.url);
mkdirSync(outDir, { recursive: true });
for (const [name, rows] of Object.entries(examples)) {
  writeFileSync(new URL(`${name}.png`, outDir), renderSplitsPng(rows));
  console.log(`examples/${name}.png`);
}
