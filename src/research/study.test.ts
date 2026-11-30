import { describe, it, expect } from "vitest";
import { summarize, type TargetResult } from "./study.js";

function tool(subject: string, verdict: "PASS" | "WARN" | "BLOCK", score: number, reasons: string[] = []) {
  return { subject, verdict, score, reasons };
}

const results: TargetResult[] = [
  {
    id: "a",
    label: "server-a",
    ok: true,
    worstScore: 10,
    findings: [tool("t1", "PASS", 0), tool("t2", "BLOCK", 10, ["poison"])],
  },
  {
    id: "b",
    label: "server-b",
    ok: true,
    worstScore: 3,
    findings: [tool("t3", "WARN", 3, ["over-broad"]), tool("t4", "WARN", 3, ["over-broad"])],
  },
  { id: "c", label: "server-c", ok: false, error: "timed out", findings: [], worstScore: 0 },
];

describe("summarize", () => {
  it("counts servers, including failures", () => {
    const s = summarize(results);
    expect(s.serversScanned).toBe(3);
    expect(s.serversReachable).toBe(2);
    expect(s.serversFailed).toBe(1);
  });

  it("aggregates tools and verdicts across reachable servers", () => {
    const s = summarize(results);
    expect(s.totalTools).toBe(4);
    expect(s.toolsByVerdict).toEqual({ PASS: 1, WARN: 2, BLOCK: 1 });
    expect(s.pctFlagged).toBe(75); // 3 of 4 flagged
  });

  it("tallies finding types and ranks worst servers", () => {
    const s = summarize(results);
    expect(s.findingCounts["over-broad"]).toBe(2);
    expect(s.worstServers[0]).toEqual({ label: "server-a", score: 10 });
  });
});
