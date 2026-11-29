/**
 * Run the live dashboard with demo traffic. Start with: npm run dashboard
 *
 * Wires the guard to the poisoned demo server, starts the dashboard, then streams guarded
 * tool calls through it so detections appear live on the page. Open http://localhost:8899.
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createPoisonedServer } from "../demo/poisoned-server.js";
import { GuardedClient } from "../guard/guarded-client.js";
import { startDashboard } from "./server.js";

const delay = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const PORT = 8899;

const server = createPoisonedServer();
const client = new Client({ name: "dashboard-agent", version: "0.0.1" });
const [c, s] = InMemoryTransport.createLinkedPair();
await server.connect(s);
await client.connect(c);
const guard = new GuardedClient(client);

startDashboard(() => guard.log, PORT);
console.log(`\n  mcp-security dashboard: http://localhost:${PORT}`);
console.log("  streaming guarded traffic, open the page to watch detections appear\n");

// First the tool scan (3 verdicts, including the poisoned get_weather).
await delay(1200);
await guard.listSafeTools();

// Then keep calling tools so the feed stays live for a screen recording.
const calls: Array<[string, Record<string, unknown>]> = [
  ["add", { a: 2, b: 3 }],
  ["read_notes", {}],
  ["add", { a: 10, b: 5 }],
  ["read_notes", {}],
];
let i = 0;
setInterval(() => {
  const [name, args] = calls[i % calls.length];
  i += 1;
  void guard.callToolGuarded(name, args);
}, 1600);
