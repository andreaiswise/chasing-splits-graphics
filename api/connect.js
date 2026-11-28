// Step 1 of connecting Strava: sends you to Strava's "Authorize" page.
// Open: https://<your-site>/api/connect?key=YOUR_APP_KEY

import { authorizeUrl } from "../src/strava-api.js";
import { hasValidKey, forbidden, originOf } from "../src/server.js";

export function GET(request) {
  if (!hasValidKey(request)) return forbidden();
  const key = new URL(request.url).searchParams.get("key");
  return Response.redirect(authorizeUrl(originOf(request), key), 302);
}
