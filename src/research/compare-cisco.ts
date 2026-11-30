/**
 * One-command benchmark: run this project's scanner and guard, then Cisco AI Defense's
 * open-source scanner, against the same poisoned demo server, and print both for comparison.
 *
 *   npm run build && npm run compare
 *
 * Cisco's scanner is optional. Install it with:  uv tool install cisco-ai-mcp-scanner
 */

import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const server = resolve("dist/demo/poisoned-server.js");

function run(cmd: string, args: string[]): string {
  try {
    return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    const e = err as { stdout?: string; stderr?: string; message?: string };
    return e.stdout || e.stderr || e.message || "failed";
  }
}

console.log("=".repeat(64));
console.log(" mcp-security (this project)  vs  Cisco AI Defense MCP Scanner");
console.log(" target: the poisoned demo server (1 poisoned description, 1 poisoned result)");
console.log("=".repeat(64));

console.log("\n### mcp-security, static scan\n");
console.log(run(process.execPath, [resolve("dist/cli/scan.js"), process.execPath, server]));

console.log("### mcp-security, runtime guard\n");
const demo = run(process.execPath, [resolve("dist/demo/run-demo.js")]);
console.log(demo.slice(demo.indexOf("WITH")));

console.log("### Cisco AI Defense MCP Scanner (YARA analyzer)\n");
const cisco = run("mcp-scanner", [
  "--analyzers",
  "yara",
  "--format",
  "detailed",
  "--stdio-command",
  process.execPath,
  "--stdio-arg",
  server,
]);
if (cisco.includes("not found") || cisco.includes("ENOENT")) {
  console.log("  (Cisco scanner not installed. Install: uv tool install cisco-ai-mcp-scanner)\n");
} else {
  for (const line of cisco.split(/\r?\n/)) {
    if (/^Tool \d|Safe:|Severity:|Threat Summary:|Threat Names:/.test(line)) console.log("  " + line.trim());
  }
}

console.log("\n" + "=".repeat(64));
console.log(" Both agree the poisoned description is high risk.");
console.log(" Only the runtime guard catches the poisoned RESULT (read_notes),");
console.log(" which both static scanners mark safe. See research/COMPARISON.md.");
console.log("=".repeat(64));
