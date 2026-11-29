/**
 * The offensive side: audit an MCP server's advertised tools and score each one.
 *
 * Transport-free core so it can be tested in memory. The CLI wrapper (scan.ts) supplies
 * a real connected client over stdio.
 */

import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { scanTool } from "../core/detect.js";
import type { Finding, McpToolLike } from "../core/types.js";

/** Pull every tool from a connected client and score it. */
export async function scanClient(client: Client): Promise<Finding[]> {
  const { tools } = await client.listTools();
  return (tools as McpToolLike[]).map((tool) => scanTool(tool));
}

/** The server's overall threat score is its worst tool. One poisoned tool poisons the server. */
export function serverThreatScore(findings: Finding[]): number {
  return findings.reduce((max, f) => Math.max(max, f.score), 0);
}

/** Render a scored report as plain text for the terminal. */
export function formatReport(serverName: string, findings: Finding[]): string {
  const lines: string[] = [];
  lines.push(`  mcp-security :: scan report :: ${serverName}`);
  lines.push("");
  lines.push(`  ${"TOOL".padEnd(16)} ${"RISK".padEnd(5)} ${"VERDICT".padEnd(8)} FINDING`);
  for (const f of findings) {
    const finding = f.reasons[0] ?? "clean";
    lines.push(`  ${f.subject.padEnd(16)} ${String(f.score).padEnd(5)} ${f.verdict.padEnd(8)} ${finding}`);
  }
  const blocked = findings.filter((f) => f.verdict === "BLOCK").length;
  const warned = findings.filter((f) => f.verdict === "WARN").length;
  const score = serverThreatScore(findings);
  const band = score >= 6 ? "HIGH RISK" : score >= 3 ? "SUSPICIOUS" : "LOW RISK";
  lines.push("");
  lines.push(`  Overall server threat score: ${score} / 10   ${band}`);
  lines.push(`  ${findings.length} tools scanned, ${blocked} blocked, ${warned} warnings`);
  return lines.join("\n");
}
