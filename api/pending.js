// For the automatic Shortcut: lists graphics waiting to be saved to Photos.
// Open: https://<your-site>/api/pending?key=YOUR_APP_KEY
// Each link in the list downloads one graphic and removes it from the queue.

import { listPendingGraphics } from "../src/store.js";
import { hasValidKey, forbidden, originOf, json } from "../src/server.js";

export async function GET(request) {
  if (!hasValidKey(request)) return forbidden();
  const key = new URL(request.url).searchParams.get("key");
  const names = await listPendingGraphics();
  const links = names.map(
    (name) => `${originOf(request)}/api/graphic?${new URLSearchParams({ key, name })}`,
  );
  return json({ count: links.length, links });
}
