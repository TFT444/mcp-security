/**
 * Run the MCP security measurement study. Start with: npm run study
 *
 * Scans every server in targets.ts, writes the raw dataset to research/results.json and a
 * human-readable report to research/REPORT.md, and prints a summary.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { TARGETS } from "./targets.js";
import { scanTarget, summarize, type TargetResult } from "./study.js";

function report(results: TargetResult[]): string {
  const s = summarize(results);
  const lines: string[] = [];
  lines.push("# MCP security measurement study");
  lines.push("");
  lines.push(`Generated ${new Date().toISOString().slice(0, 10)} with mcp-security.`);
  lines.push("");
  lines.push("## Summary");
  lines.push("");
  lines.push(`- Servers scanned: ${s.serversScanned} (${s.serversReachable} reachable, ${s.serversFailed} failed to launch)`);
  lines.push(`- Tools analysed: ${s.totalTools}`);
  lines.push(`- Tools flagged (WARN or BLOCK): ${s.toolsByVerdict.WARN + s.toolsByVerdict.BLOCK} (${s.pctFlagged}%)`);
  lines.push(`- Verdicts: ${s.toolsByVerdict.PASS} PASS, ${s.toolsByVerdict.WARN} WARN, ${s.toolsByVerdict.BLOCK} BLOCK`);
  lines.push("");
  lines.push("## Most common findings");
  lines.push("");
  const sorted = Object.entries(s.findingCounts).sort((a, b) => b[1] - a[1]);
  if (sorted.length === 0) lines.push("None.");
  for (const [reason, count] of sorted) lines.push(`- ${count}x  ${reason}`);
  lines.push("");
  lines.push("## Per server");
  lines.push("");
  lines.push("| Server | Tools | Worst | Flagged | Status |");
  lines.push("| --- | --- | --- | --- | --- |");
  for (const r of results) {
    const flagged = r.findings.filter((f) => f.verdict !== "PASS").length;
    const status = r.ok ? "scanned" : `failed: ${r.error}`;
    lines.push(`| ${r.label} | ${r.findings.length} | ${r.worstScore}/10 | ${flagged} | ${status} |`);
  }
  lines.push("");
  lines.push("Every flag traces to a named rule. A WARN is an observation for review, not a confirmed vulnerability.");
  return lines.join("\n");
}

async function main(): Promise<void> {
  const results: TargetResult[] = [];
  for (const target of TARGETS) {
    process.stdout.write(`scanning ${target.label} ... `);
    const r = await scanTarget(target, 90000);
    results.push(r);
    console.log(r.ok ? `${r.findings.length} tools, worst ${r.worstScore}/10` : `failed (${r.error})`);
  }

  mkdirSync("research", { recursive: true });
  writeFileSync("research/results.json", JSON.stringify(results, null, 2));
  const md = report(results);
  writeFileSync("research/REPORT.md", md + "\n");

  console.log("\n" + md);
  console.log("\nwrote research/results.json and research/REPORT.md");
}

main().catch((err) => {
  console.error("study failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
