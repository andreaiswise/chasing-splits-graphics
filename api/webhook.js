// Strava calls this address. Strava requires an answer within two seconds,
// so it replies right away and draws the graphic in the background.

import { waitUntil } from "@vercel/functions";
import { getActivity, connectedAthleteId } from "../src/strava-api.js";
import { shouldAutoGenerate, splitsToRows } from "../src/strava.js";
import { savePendingGraphic } from "../src/store.js";
import { drawActivity, graphicFileName, json } from "../src/server.js";

// Strava checks the address once when pings are first turned on.
export function GET(request) {
  const params = new URL(request.url).searchParams;
  const tokenMatches = process.env.APP_KEY && params.get("hub.verify_token") === process.env.APP_KEY;
  if (params.get("hub.mode") !== "subscribe" || !tokenMatches) return json({ error: "not allowed" }, 403);
  return json({ "hub.challenge": params.get("hub.challenge") });
}

export async function makeGraphicFor(activityId, ownerId) {
  // Only your own new activities. Edits are ignored on purpose: use "Redo splits" for those.
  if (String(ownerId) !== String(await connectedAthleteId())) return "skipped: not your activity";
  const activity = await getActivity(activityId);
  if (!shouldAutoGenerate(activity)) return "skipped: not a run, or under 5 minutes";
  if (splitsToRows(activity).length === 0) return "skipped: no splits";
  await savePendingGraphic(graphicFileName(activity), drawActivity(activity));
  return "saved";
}

export async function POST(request) {
  const event = await request.json().catch(() => ({}));
  if (event.object_type === "activity" && event.aspect_type === "create") {
    waitUntil(
      makeGraphicFor(event.object_id, event.owner_id)
        .then((outcome) => console.log(`activity ${event.object_id}: ${outcome}`))
        .catch((error) => console.error(`activity ${event.object_id} failed:`, error)),
    );
  }
  return json({ ok: true });
}
