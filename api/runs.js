// For the "Redo splits" Shortcut: the list of runs to choose from.
//   /api/runs?key=...                  your last 5 runs (skipping accidental starts)
//   /api/runs?key=...&date=2026-11-10  every run on that day, short ones included
// Answers with { "label shown in the list": activity id, ... }

import { listActivities } from "../src/strava-api.js";
import { isRun, shouldAutoGenerate, runLabel } from "../src/strava.js";
import { hasValidKey, forbidden, json } from "../src/server.js";

const DAY = 24 * 60 * 60;

export function labelsToIds(activities) {
  const choices = {};
  for (const activity of activities) {
    let label = runLabel(activity);
    for (let n = 2; label in choices; n++) label = `${runLabel(activity)} (${n})`;
    choices[label] = String(activity.id);
  }
  return choices;
}

export async function GET(request) {
  if (!hasValidKey(request)) return forbidden();
  const date = new URL(request.url).searchParams.get("date");

  if (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: "Use a date like 2026-11-10" }, 400);
    // Strava filters by UTC, so ask for a wide window and match your local date exactly.
    const midnight = Date.parse(`${date}T00:00:00Z`) / 1000;
    const activities = await listActivities({ perPage: 50, after: midnight - DAY, before: midnight + 2 * DAY });
    const runs = activities
      .filter((a) => isRun(a) && String(a.start_date_local).startsWith(date))
      .sort((a, b) => String(a.start_date_local).localeCompare(String(b.start_date_local)));
    return json(labelsToIds(runs));
  }

  const recent = await listActivities({ perPage: 30 });
  return json(labelsToIds(recent.filter(shouldAutoGenerate).slice(0, 5)));
}
