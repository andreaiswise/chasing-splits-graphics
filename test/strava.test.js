// Checks for reading Strava activities. Run them with: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { splitsToRows, shouldAutoGenerate, runLabel, formatDuration } from "../src/strava.js";

// Shaped like Strava's data for Run #14: a treadmill run of about 1.39 miles.
const run14 = {
  name: "Evening Run",
  sport_type: "Run",
  type: "Run",
  trainer: true,
  workout_type: 0,
  start_date_local: "2026-11-17T18:40:00Z",
  distance: 2232.1,
  moving_time: 1390,
  elapsed_time: 1402,
  splits_standard: [
    { split: 1, distance: 1609.3, moving_time: 993, average_speed: 1.62065, elevation_difference: 0, average_heartrate: 146.4 },
    { split: 2, distance: 622.8, moving_time: 397, average_speed: 1.57009, elevation_difference: 0, average_heartrate: 147.2 },
  ],
};

test("Run #14 comes out the same as the posted graphic", () => {
  assert.deepEqual(splitsToRows(run14), [
    { mi: "1", pace: "16:33", elev: "-", hr: "146" },
    { mi: "0.3", pace: "17:05", elev: "-", hr: "147" },
  ]);
});

test("outdoor runs show elevation change in feet", () => {
  const outdoor = { ...run14, trainer: false, splits_standard: [
    { split: 1, distance: 1609.3, average_speed: 1.96, elevation_difference: -5.8, average_heartrate: 147 },
    { split: 2, distance: 1609.3, average_speed: 1.53, elevation_difference: 12.5, average_heartrate: 149 },
  ] };
  assert.deepEqual(splitsToRows(outdoor).map((r) => r.elev), ["-19", "41"]);
});

test("missing heart rate and speed become dashes", () => {
  const gaps = { ...run14, splits_standard: [{ split: 1, distance: 1609.3, average_speed: 0, elevation_difference: 3 }] };
  assert.deepEqual(splitsToRows(gaps), [{ mi: "1", pace: "-", elev: "-", hr: "-" }]);
});

test("a tiny leftover split at the end is dropped", () => {
  const tail = { ...run14, splits_standard: [...run14.splits_standard, { split: 3, distance: 20, average_speed: 1.5 }] };
  assert.equal(splitsToRows(tail).length, 2);
});

test("runs over 5 minutes get a graphic automatically", () => {
  assert.equal(shouldAutoGenerate(run14), true);
});

test("accidental starts under 5 minutes are skipped", () => {
  assert.equal(shouldAutoGenerate({ ...run14, moving_time: 240, elapsed_time: 1200 }), false);
});

test("walks, rows and other activities are skipped", () => {
  assert.equal(shouldAutoGenerate({ ...run14, sport_type: "Walk", type: "Walk" }), false);
  assert.equal(shouldAutoGenerate({ ...run14, sport_type: "Rowing", type: "Rowing" }), false);
});

test("trail runs and virtual runs count as runs", () => {
  assert.equal(shouldAutoGenerate({ ...run14, sport_type: "TrailRun" }), true);
  assert.equal(shouldAutoGenerate({ ...run14, sport_type: "VirtualRun", type: "VirtualRun" }), true);
});

test("list label shows date, distance, time and name", () => {
  assert.equal(runLabel(run14), "Tue, Nov 17 · 1.39 mi · 23:10 · Evening Run");
});

test("races use clock time, like Strava shows them", () => {
  assert.equal(runLabel({ ...run14, workout_type: 1 }), "Tue, Nov 17 · 1.39 mi · 23:22 · Evening Run");
});

test("durations over an hour include hours", () => {
  assert.equal(formatDuration(3735), "1:02:15");
  assert.equal(formatDuration(59.6), "1:00");
});
