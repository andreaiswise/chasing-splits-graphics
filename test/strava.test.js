// Checks for reading Strava activities. Run them with: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { splitsToRows, shouldAutoGenerate, runLabel, formatDuration } from "../src/strava.js";

// Made-up data shaped like Strava's: a treadmill run of about 1.42 miles.
const treadmillRun = {
  name: "Morning Run",
  sport_type: "Run",
  type: "Run",
  trainer: true,
  workout_type: 0,
  start_date_local: "2026-11-10T07:15:00Z",
  distance: 2285.3,
  moving_time: 1291,
  elapsed_time: 1305,
  splits_standard: [
    { split: 1, distance: 1609.3, moving_time: 900, average_speed: 1.78816, elevation_difference: 0, average_heartrate: 150.4 },
    { split: 2, distance: 676, moving_time: 391, average_speed: 1.73048, elevation_difference: 0, average_heartrate: 152.6 },
  ],
};

test("a treadmill run becomes rows with dashes for elevation", () => {
  assert.deepEqual(splitsToRows(treadmillRun), [
    { mi: "1", pace: "15:00", elev: "-", hr: "150" },
    { mi: "0.4", pace: "15:30", elev: "-", hr: "153" },
  ]);
});

test("outdoor runs show elevation change in feet", () => {
  const outdoor = { ...treadmillRun, trainer: false, splits_standard: [
    { split: 1, distance: 1609.3, average_speed: 1.96, elevation_difference: -5.8, average_heartrate: 147 },
    { split: 2, distance: 1609.3, average_speed: 1.53, elevation_difference: 12.5, average_heartrate: 149 },
  ] };
  assert.deepEqual(splitsToRows(outdoor).map((r) => r.elev), ["-19", "41"]);
});

test("missing heart rate and speed become dashes", () => {
  const gaps = { ...treadmillRun, splits_standard: [{ split: 1, distance: 1609.3, average_speed: 0, elevation_difference: 3 }] };
  assert.deepEqual(splitsToRows(gaps), [{ mi: "1", pace: "-", elev: "-", hr: "-" }]);
});

test("a tiny leftover split at the end is dropped", () => {
  const tail = { ...treadmillRun, splits_standard: [...treadmillRun.splits_standard, { split: 3, distance: 20, average_speed: 1.5 }] };
  assert.equal(splitsToRows(tail).length, 2);
});

test("runs over 5 minutes get a graphic automatically", () => {
  assert.equal(shouldAutoGenerate(treadmillRun), true);
});

test("accidental starts under 5 minutes are skipped", () => {
  assert.equal(shouldAutoGenerate({ ...treadmillRun, moving_time: 240, elapsed_time: 1200 }), false);
});

test("walks, rows and other activities are skipped", () => {
  assert.equal(shouldAutoGenerate({ ...treadmillRun, sport_type: "Walk", type: "Walk" }), false);
  assert.equal(shouldAutoGenerate({ ...treadmillRun, sport_type: "Rowing", type: "Rowing" }), false);
});

test("trail runs and virtual runs count as runs", () => {
  assert.equal(shouldAutoGenerate({ ...treadmillRun, sport_type: "TrailRun" }), true);
  assert.equal(shouldAutoGenerate({ ...treadmillRun, sport_type: "VirtualRun", type: "VirtualRun" }), true);
});

test("list label shows date, distance, time and name", () => {
  assert.equal(runLabel(treadmillRun), "Tue, Nov 10 · 1.42 mi · 21:31 · Morning Run");
});

test("races use clock time, like Strava shows them", () => {
  assert.equal(runLabel({ ...treadmillRun, workout_type: 1 }), "Tue, Nov 10 · 1.42 mi · 21:45 · Morning Run");
});

test("durations over an hour include hours", () => {
  assert.equal(formatDuration(3735), "1:02:15");
  assert.equal(formatDuration(59.6), "1:00");
});
