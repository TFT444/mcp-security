/**
 * Tiny dependency-free HTTP server for the live guard dashboard.
 *
 * Serves the UI at `/` and the guard's verdict log as JSON at `/api/events`.
 * The page polls `/api/events` once a second, so detections appear live.
 */

import { createServer, type Server } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { GuardEvent } from "../guard/guarded-client.js";

const here = dirname(fileURLToPath(import.meta.url));
const INDEX_HTML = join(here, "public", "index.html");

/**
 * Start the dashboard. `getEvents` is called on every poll and must return the current
 * verdict log (for example `() => guardedClient.log`).
 */
export function startDashboard(getEvents: () => GuardEvent[], port = 8899): Server {
  const html = readFileSync(INDEX_HTML, "utf8");

  const server = createServer((req, res) => {
    if (req.url === "/api/events") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(getEvents()));
      return;
    }
    if (req.url === "/" || req.url === "/index.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }
    res.writeHead(404);
    res.end("not found");
  });

  // Bind to loopback only. This is a local dashboard, not a public service.
  server.listen(port, "127.0.0.1");
  return server;
}
