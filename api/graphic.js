// Downloads one waiting graphic, then removes it so it's never saved twice.

import { takePendingGraphic } from "../src/store.js";
import { hasValidKey, forbidden, pngResponse } from "../src/server.js";

const SAFE_NAME = /^splits-[\w-]+\.png$/;

export async function GET(request) {
  if (!hasValidKey(request)) return forbidden();
  const name = new URL(request.url).searchParams.get("name") || "";
  if (!SAFE_NAME.test(name)) return new Response("Bad graphic name", { status: 400 });
  const png = await takePendingGraphic(name);
  if (!png) return new Response("Already collected, or not found", { status: 404 });
  return pngResponse(png, name);
}
