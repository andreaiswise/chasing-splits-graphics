// Turns on Strava's "new activity" pings. Only needs to be opened once.
// Open: https://<your-site>/api/subscribe?key=YOUR_APP_KEY

import { createWebhookSubscription } from "../src/strava-api.js";
import { hasValidKey, forbidden, originOf, page } from "../src/server.js";

export async function GET(request) {
  if (!hasValidKey(request)) return forbidden();
  const result = await createWebhookSubscription(originOf(request), process.env.APP_KEY);
  if (result.ok) return page("Pings are on", "Strava will now tell this program about every new activity.");
  if (result.text.includes("already exists")) return page("Pings were already on", "Nothing to do.");
  return page("Couldn't turn on pings", `Strava said (${result.status}): ${result.text}`, 502);
}
