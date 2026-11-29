/**
 * `scan` CLI: launch an MCP server, pull its tools, and print a scored security report.
 *
 * Usage:
 *   mcp-security scan <command> [args...]
 *
 * Example (against the bundled poisoned demo, after `npm run build`):
 *   node dist/cli/scan.js node dist/demo/poisoned-server.js
 *
 * Exit code is 1 if any tool is BLOCKed, so it can gate a CI pipeline.
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { scanClient, formatReport } from "./scan-core.js";

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  if (argv.length === 0) {
    console.error("Usage: mcp-security scan <command> [args...]");
    console.error("Example: node dist/cli/scan.js node dist/demo/poisoned-server.js");
    process.exit(2);
  }

  const [command, ...args] = argv;
  const label = [command, ...args].join(" ");

  const transport = new StdioClientTransport({ command, args });
  const client = new Client({ name: "mcp-security-scan", version: "0.1.0" });
  await client.connect(transport);

  const findings = await scanClient(client);
  console.log("");
  console.log(formatReport(label, findings));
  console.log("");

  await client.close();
  process.exit(findings.some((f) => f.verdict === "BLOCK") ? 1 : 0);
}

main().catch((err) => {
  console.error("scan failed:", err instanceof Error ? err.message : err);
  process.exit(2);
});
