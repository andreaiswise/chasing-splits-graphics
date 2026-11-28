// Talks to Strava: logging in, keeping the login fresh, and fetching runs.
// Strava logins expire every six hours; the "refresh token" gets a new one.

import { loadTokens, saveTokens } from "./store.js";

const STRAVA = "https://www.strava.com";

function clientCredentials() {
  const id = process.env.STRAVA_CLIENT_ID;
  const secret = process.env.STRAVA_CLIENT_SECRET;
  if (!id || !secret) throw new Error("STRAVA_CLIENT_ID and STRAVA_CLIENT_SECRET must be set in Vercel");
  return { client_id: id, client_secret: secret };
}

async function tokenRequest(params) {
  const response = await fetch(`${STRAVA}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...clientCredentials(), ...params }),
  });
  if (!response.ok) throw new Error(`Strava login failed (${response.status}): ${await response.text()}`);
  return response.json();
}

export function authorizeUrl(origin, state) {
  const params = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID,
    redirect_uri: `${origin}/api/callback`,
    response_type: "code",
    approval_prompt: "force",
    scope: "activity:read_all",
    state,
  });
  return `${STRAVA}/oauth/authorize?${params}`;
}

// After you approve on Strava's page: trade the one-time code for a login.
export async function connect(code) {
  const data = await tokenRequest({ code, grant_type: "authorization_code" });
  const tokens = {
    athlete_id: data.athlete?.id,
    athlete_name: [data.athlete?.firstname, data.athlete?.lastname].filter(Boolean).join(" "),
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at,
  };
  await saveTokens(tokens);
  return tokens;
}

async function accessToken() {
  const tokens = await loadTokens();
  if (!tokens) throw new Error("Not connected to Strava yet. Visit /api/connect first.");
  const now = Math.floor(Date.now() / 1000);
  if (tokens.expires_at > now + 120) return tokens.access_token;

  const data = await tokenRequest({ grant_type: "refresh_token", refresh_token: tokens.refresh_token });
  const fresh = { ...tokens, access_token: data.access_token, refresh_token: data.refresh_token, expires_at: data.expires_at };
  await saveTokens(fresh);
  return fresh.access_token;
}

export async function connectedAthleteId() {
  const tokens = await loadTokens();
  return tokens?.athlete_id ?? null;
}

async function apiGet(path) {
  const response = await fetch(`${STRAVA}/api/v3${path}`, {
    headers: { Authorization: `Bearer ${await accessToken()}` },
  });
  if (!response.ok) throw new Error(`Strava request failed (${response.status}): ${await response.text()}`);
  return response.json();
}

// One run with its per-mile splits.
export function getActivity(id) {
  return apiGet(`/activities/${encodeURIComponent(id)}`);
}

// Recent activities, newest first. `after`/`before` are Unix timestamps.
export function listActivities({ perPage = 30, after, before } = {}) {
  const params = new URLSearchParams({ per_page: String(perPage) });
  if (after) params.set("after", String(after));
  if (before) params.set("before", String(before));
  return apiGet(`/athlete/activities?${params}`);
}

// Turns on the "new activity" pings. Strava checks /api/webhook right away.
export async function createWebhookSubscription(origin, verifyToken) {
  const body = new URLSearchParams({
    ...clientCredentials(),
    callback_url: `${origin}/api/webhook`,
    verify_token: verifyToken,
  });
  const response = await fetch(`${STRAVA}/api/v3/push_subscriptions`, { method: "POST", body });
  const text = await response.text();
  return { ok: response.ok, status: response.status, text };
}
