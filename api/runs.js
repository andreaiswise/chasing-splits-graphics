// For the "Redo splits" Shortcut: the list of runs to choose from.
//   /api/runs?key=...                  your last 5 runs (skipping accidental starts),
//                                      plus an "Older run…" choice
//   /api/runs?key=...&date=2026-11-10  every run on that day, short ones included
// Answers with { "label shown in the list": "link that draws that run", ... }
// so the Shortcut only has to open whichever link you pick.

import { listActivities } from "../src/strava-api.js";
import { isRun, shouldAutoGenerate, runLabel } from "../src/strava.js";
import { hasValidKey, forbidden, originOf, json } from "../src/server.js";

const DAY = 24 * 60 * 60;
export const OLDER_CHOICE = "Older run…";
export const OLDER_VALUE = "older";
export const NONE_CHOICE = "No runs that day";

export function choicesFor(activities, origin, key) {
  const choices = {};
  for (const activity of activities) {
    let label = runLabel(activity);
    for (let n = 2; label in choices; n++) label = `${runLabel(activity)} (${n})`;
    choices[label] = `${origin}/api/redo?${new URLSearchParams({ key, id: String(activity.id) })}`;
  }
  return choices;
}

export async function GET(request) {
  if (!hasValidKey(request)) return forbidden();
  const params = new URL(request.url).searchParams;
  const key = params.get("key");
  const origin = originOf(request);
  const date = params.get("date");

  if (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: "Use a date like 2026-11-10" }, 400);
    // Strava filters by UTC, so ask for a wide window and match your local date exactly.
    const midnight = Date.parse(`${date}T00:00:00Z`) / 1000;
    const activities = await listActivities({ perPage: 50, after: midnight - DAY, before: midnight + 2 * DAY });
    const runs = activities
      .filter((a) => isRun(a) && String(a.start_date_local).startsWith(date))
      .sort((a, b) => String(a.start_date_local).localeCompare(String(b.start_date_local)));
    if (runs.length === 0) return json({ [NONE_CHOICE]: `${origin}/api/redo?${new URLSearchParams({ key, id: "none" })}` });
    return json(choicesFor(runs, origin, key));
  }

  const recent = await listActivities({ perPage: 30 });
  return json({ ...choicesFor(recent.filter(shouldAutoGenerate).slice(0, 5), origin, key), [OLDER_CHOICE]: OLDER_VALUE });
}
