// For isolated CI runners without a shared loopback server. Keep the same
// origin for IndexedDB, popups and audio. Only serve regular dist files.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, sep, extname } from "node:path";
const root = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
const types = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css" };

export async function useOfflineBuild(context) {
  if (process.env.STUDIO_OFFLINE !== "1") return;
  await context.route("http://127.0.0.1:4173/**", async route => {
    const path = new URL(route.request().url()).pathname;
    const file = resolve(root, path === "/" ? "index.html" : "." + path);
    const mime = types[extname(file)];
    if (!file.startsWith(root + sep) || !mime) return route.fulfill({status:404});
    const body = await readFile(file);
    await route.fulfill({body,contentType:mime + "; charset=utf-8"});
  });
}
