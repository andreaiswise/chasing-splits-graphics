// For the "Redo splits" Shortcut: draws a fresh graphic from Strava's latest
// data for one run and sends it straight back to your phone.
// Open: https://<your-site>/api/redo?key=YOUR_APP_KEY&id=STRAVA_ACTIVITY_ID

import { getActivity } from "../src/strava-api.js";
import { hasValidKey, forbidden, drawActivity, graphicFileName, pngResponse } from "../src/server.js";

export async function GET(request) {
  if (!hasValidKey(request)) return forbidden();
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^\d+$/.test(id)) return new Response("Missing or bad run id", { status: 400 });
  const activity = await getActivity(id);
  return pngResponse(drawActivity(activity), graphicFileName(activity, { updated: true }));
}
