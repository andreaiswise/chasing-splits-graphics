// Step 2 of connecting Strava: Strava sends you back here after you approve.

import { connect } from "../src/strava-api.js";
import { page } from "../src/server.js";

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  if (params.get("error")) {
    return page("Not connected", "Strava says access wasn't approved. You can try again from the connect link.", 400);
  }
  // The key travels through Strava and comes back as "state", proving this is your request.
  if (!process.env.APP_KEY || params.get("state") !== process.env.APP_KEY) {
    return page("Not connected", "This link didn't come from your connect page.", 403);
  }
  if (!(params.get("scope") || "").includes("activity:read_all")) {
    return page("Almost", "Please leave the box for reading your activities checked, including private ones, and try again.", 400);
  }
  const tokens = await connect(params.get("code"));
  return page("Connected to Strava", `Signed in as ${tokens.athlete_name || "you"}. You can close this page.`);
}
