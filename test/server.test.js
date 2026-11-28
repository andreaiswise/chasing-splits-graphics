// Checks for the web addresses that work without Strava or storage.

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { hasValidKey, graphicFileName } from "../src/server.js";
import { GET as connect } from "../api/connect.js";
import { GET as webhookCheck, POST as webhookPing } from "../api/webhook.js";
import { GET as graphic } from "../api/graphic.js";
import { choicesFor } from "../api/runs.js";

const KEY = "test-key-0123456789abcdef";

beforeEach(() => {
  process.env.APP_KEY = KEY;
  process.env.STRAVA_CLIENT_ID = "12345";
  process.env.STRAVA_CLIENT_SECRET = "not-a-real-secret";
});

const at = (path) => new Request(`https://example.vercel.app${path}`);

test("addresses refuse a missing or wrong key", () => {
  assert.equal(hasValidKey(at("/api/pending")), false);
  assert.equal(hasValidKey(at("/api/pending?key=wrong")), false);
  assert.equal(hasValidKey(at(`/api/pending?key=${KEY}`)), true);
});

test("a short APP_KEY is never accepted", () => {
  process.env.APP_KEY = "short";
  assert.equal(hasValidKey(at("/api/pending?key=short")), false);
});

test("connect sends you to Strava with the right details", () => {
  const response = connect(at(`/api/connect?key=${KEY}`));
  assert.equal(response.status, 302);
  const target = new URL(response.headers.get("location"));
  assert.equal(target.origin, "https://www.strava.com");
  assert.equal(target.searchParams.get("client_id"), "12345");
  assert.equal(target.searchParams.get("redirect_uri"), "https://example.vercel.app/api/callback");
  assert.equal(target.searchParams.get("scope"), "activity:read_all");
});

test("connect refuses without the key", () => {
  assert.equal(connect(at("/api/connect")).status, 403);
});

test("webhook passes Strava's one-time check", async () => {
  const response = webhookCheck(at(`/api/webhook?hub.mode=subscribe&hub.verify_token=${KEY}&hub.challenge=abc123`));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { "hub.challenge": "abc123" });
});

test("webhook check fails with the wrong token", () => {
  const response = webhookCheck(at("/api/webhook?hub.mode=subscribe&hub.verify_token=nope&hub.challenge=abc"));
  assert.equal(response.status, 403);
});

test("webhook answers edits and deletes right away without doing anything", async () => {
  for (const aspect_type of ["update", "delete"]) {
    const request = new Request("https://example.vercel.app/api/webhook", {
      method: "POST",
      body: JSON.stringify({ object_type: "activity", aspect_type, object_id: 1, owner_id: 2 }),
    });
    assert.equal((await webhookPing(request)).status, 200);
  }
});

test("graphic downloads only accept graphic file names", async () => {
  const response = await graphic(at(`/api/graphic?key=${KEY}&name=../state/strava.json`));
  assert.equal(response.status, 400);
});

test("graphic file names include the date and run id", () => {
  const run = { id: 123, start_date_local: "2026-11-10T07:15:00Z" };
  assert.equal(graphicFileName(run), "splits-2026-11-10-123.png");
  assert.equal(graphicFileName(run, { updated: true }), "splits-2026-11-10-123-updated.png");
});

test("run list gives each run a unique label and a ready-made redo link", () => {
  const run = { id: 1, name: "Morning Run", start_date_local: "2026-11-28T07:00:00Z", distance: 6630, moving_time: 2917 };
  const choices = choicesFor([run, { ...run, id: 2 }], "https://example.vercel.app", KEY);
  const [first, second] = Object.keys(choices);
  assert.equal(first, "Sat, Nov 28 · 4.12 mi · 48:37 · Morning Run");
  assert.match(second, /\(2\)$/);
  assert.equal(choices[first], `https://example.vercel.app/api/redo?key=${KEY}&id=1`);
});

test("lists declare their text encoding so the · separator shows correctly", async () => {
  const { json } = await import("../src/server.js");
  assert.equal(json({}).headers.get("content-type"), "application/json; charset=utf-8");
});
