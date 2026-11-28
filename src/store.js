// Everything the program saves lives in a private Vercel Blob store:
//   state/strava.json  your Strava login (never public)
//   pending/*.png      finished graphics waiting for your iPhone to collect

import { put, get, del, list } from "@vercel/blob";

const TOKENS_PATH = "state/strava.json";
const PENDING_PREFIX = "pending/";

async function readText(pathname) {
  const result = await get(pathname, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  return await new Response(result.stream).text();
}

export async function loadTokens() {
  const text = await readText(TOKENS_PATH);
  return text ? JSON.parse(text) : null;
}

export async function saveTokens(tokens) {
  await put(TOKENS_PATH, JSON.stringify(tokens), {
    access: "private",
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: "application/json",
  });
}

export async function savePendingGraphic(fileName, png) {
  await put(PENDING_PREFIX + fileName, png, {
    access: "private",
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: "image/png",
  });
}

// Oldest first, so they land in Photos in the order you ran them.
export async function listPendingGraphics() {
  const { blobs } = await list({ prefix: PENDING_PREFIX });
  return blobs
    .map((b) => b.pathname.slice(PENDING_PREFIX.length))
    .filter((name) => name.endsWith(".png"))
    .sort();
}

// Hands over a waiting graphic and removes it, so it's only collected once.
export async function takePendingGraphic(fileName) {
  const pathname = PENDING_PREFIX + fileName;
  const result = await get(pathname, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  const png = new Uint8Array(await new Response(result.stream).arrayBuffer());
  await del(pathname);
  return png;
}
