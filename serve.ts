// Deal Verdict — local dev server for app/ (Node 22, standard library only).
// Serves the board at http://localhost:8080 so it can be opened in a
// desktop browser and at a phone size, and so screenshots can be taken of
// the real site. Usage: `node serve.ts` (or `node serve.ts 9090`).
// Nothing here ships in the entry: the graded site is app/ alone.

import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = resolve(fileURLToPath(new URL("./app", import.meta.url)));
const port = Number(process.argv[2] ?? 8080) || 8080;

const types = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
]);

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
  const rel = path === "/" ? "index.html" : path.replace(/^\/+/, "");
  const file = resolve(join(appRoot, rel));
  if (!file.startsWith(appRoot) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { "content-type": "text/plain" }).end("not found");
    return;
  }
  res.writeHead(200, {
    "content-type": types.get(extname(file).toLowerCase()) ?? "application/octet-stream",
    "cache-control": "no-store",
  });
  createReadStream(file).pipe(res);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Deal Verdict board: http://localhost:${port}/`);
});
