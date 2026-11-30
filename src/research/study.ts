/**
 * Measurement study engine: scan a list of real MCP servers and aggregate the findings.
 *
 * Scanning is resilient: a server that fails to launch or times out is recorded as an error
 * and the study continues, so one bad target never sinks the run.
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { scanClient } from "../cli/scan-core.js";
import type { Finding, Verdict } from "../core/types.js";
import type { Target } from "./targets.js";

export interface TargetResult {
  id: string;
  label: string;
  note?: string;
  ok: boolean;
  error?: string;
  findings: Finding[];
  worstScore: number;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms)),
  ]);
}

/** Scan one target. Never throws: failures are returned as ok: false. */
export async function scanTarget(target: Target, timeoutMs = 45000): Promise<TargetResult> {
  const base = { id: target.id, label: target.label, note: target.note };
  const transport =
    target.kind === "http"
      ? new StreamableHTTPClientTransport(new URL(target.url!))
      : new StdioClientTransport({ command: target.command!, args: target.args ?? [] });
  const client = new Client({ name: "mcp-security-study", version: "0.1.0" });

  try {
    await withTimeout(client.connect(transport), timeoutMs);
    const findings = await withTimeout(scanClient(client), timeoutMs);
    const worstScore = findings.reduce((m, f) => Math.max(m, f.score), 0);
    return { ...base, ok: true, findings, worstScore };
  } catch (err) {
    return { ...base, ok: false, error: err instanceof Error ? err.message : String(err), findings: [], worstScore: 0 };
  } finally {
    try {
      await client.close();
    } catch {
      // already gone
    }
  }
}

export interface StudySummary {
  serversScanned: number;
  serversReachable: number;
  serversFailed: number;
  totalTools: number;
  toolsByVerdict: Record<Verdict, number>;
  pctFlagged: number; // WARN or BLOCK, of reachable tools
  findingCounts: Record<string, number>; // reason label -> count
  worstServers: Array<{ label: string; score: number }>;
}

/** Aggregate per-server results into study-wide statistics. Pure. */
export function summarize(results: TargetResult[]): StudySummary {
  const reachable = results.filter((r) => r.ok);
  const toolsByVerdict: Record<Verdict, number> = { PASS: 0, WARN: 0, BLOCK: 0 };
  const findingCounts: Record<string, number> = {};
  let totalTools = 0;

  for (const r of reachable) {
    for (const f of r.findings) {
      totalTools += 1;
      toolsByVerdict[f.verdict] += 1;
      for (const reason of f.reasons) findingCounts[reason] = (findingCounts[reason] ?? 0) + 1;
    }
  }

  const flagged = toolsByVerdict.WARN + toolsByVerdict.BLOCK;
  return {
    serversScanned: results.length,
    serversReachable: reachable.length,
    serversFailed: results.length - reachable.length,
    totalTools,
    toolsByVerdict,
    pctFlagged: totalTools === 0 ? 0 : Math.round((flagged / totalTools) * 100),
    findingCounts,
    worstServers: reachable
      .map((r) => ({ label: r.label, score: r.worstScore }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5),
  };
}
