// For the "Redo splits" Shortcut: draws a fresh graphic from Strava's latest
// data for one run and sends it straight back to your phone.
//   /api/redo?key=YOUR_APP_KEY&id=STRAVA_ACTIVITY_ID
// Add &queue=1 to put it in the waiting line instead, as if Strava had just
// sent it. Handy for testing the automatic Shortcut.

import { getActivity } from "../src/strava-api.js";
import { savePendingGraphic } from "../src/store.js";
import { hasValidKey, forbidden, drawActivity, graphicFileName, pngResponse, page } from "../src/server.js";

export async function GET(request) {
  if (!hasValidKey(request)) return forbidden();
  const params = new URL(request.url).searchParams;
  const id = params.get("id") || "";
  if (!/^\d+$/.test(id)) return page("No run picked", "There wasn't a run to redraw. Try another date.", 404);
  const activity = await getActivity(id);
  const fileName = graphicFileName(activity, { updated: true });
  const png = drawActivity(activity);
  if (params.get("queue") === "1") {
    await savePendingGraphic(fileName, png);
    return page("Queued", `${fileName} is waiting for your Shortcut to collect it.`);
  }
  return pngResponse(png, fileName);
}
