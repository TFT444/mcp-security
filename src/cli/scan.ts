/**
 * `scan` CLI: connect to an MCP server, pull its tools, and print a scored security report.
 *
 * Usage:
 *   mcp-security scan <command> [args...]      local server over stdio
 *   mcp-security scan <https url> [--sse]      remote server over HTTP (or SSE)
 *
 * Examples:
 *   node dist/cli/scan.js node dist/demo/poisoned-server.js
 *   node dist/cli/scan.js npx -y @modelcontextprotocol/server-everything
 *   node dist/cli/scan.js https://example.com/mcp
 *
 * Exit code is 1 if any tool is BLOCKed, so it can gate a CI pipeline.
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { scanClient, formatReport } from "./scan-core.js";
import { planTransport, planLabel, buildTransport } from "./transport.js";

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  if (argv.length === 0) {
    console.error("Usage: mcp-security scan <command [args...] | https-url [--sse]>");
    console.error("  local:  node dist/cli/scan.js npx -y @modelcontextprotocol/server-everything");
    console.error("  remote: node dist/cli/scan.js https://example.com/mcp");
    process.exit(2);
  }

  const plan = planTransport(argv);
  const transport = buildTransport(plan);
  const client = new Client({ name: "mcp-security-scan", version: "0.1.0" });
  await client.connect(transport);

  const findings = await scanClient(client);
  console.log("");
  console.log(formatReport(planLabel(plan), findings));
  console.log("");

  await client.close();
  process.exit(findings.some((f) => f.verdict === "BLOCK") ? 1 : 0);
}

main().catch((err) => {
  console.error("scan failed:", err instanceof Error ? err.message : err);
  process.exit(2);
});
