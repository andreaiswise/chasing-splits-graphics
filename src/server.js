// Small helpers shared by the web addresses in api/.

import { timingSafeEqual } from "node:crypto";
import { renderSplitsPng } from "./render.js";
import { splitsToRows } from "./strava.js";

// Every address except Strava's own pings needs your private APP_KEY,
// passed as ?key=... so only you (and your Shortcuts) can use them.
export function hasValidKey(request) {
  const expected = process.env.APP_KEY || "";
  const given = new URL(request.url).searchParams.get("key") || "";
  if (expected.length < 16 || given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

export function forbidden() {
  return new Response("Not allowed. Check the key in your link.", { status: 403 });
}

export function originOf(request) {
  return new URL(request.url).origin;
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export function page(title, message, status = 200) {
  const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<body style="font-family:-apple-system,system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1.5rem;color:#303030">
<h1 style="font-size:1.5rem">${title}</h1><p style="line-height:1.5">${message}</p></body>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export function pngResponse(png, fileName) {
  return new Response(png, {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `inline; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}

// "splits-2026-11-10-123456.png", or "...-updated.png" for a redo
export function graphicFileName(activity, { updated = false } = {}) {
  const day = String(activity.start_date_local || "").slice(0, 10) || "undated";
  return `splits-${day}-${activity.id}${updated ? "-updated" : ""}.png`;
}

export function drawActivity(activity) {
  return renderSplitsPng(splitsToRows(activity));
}
