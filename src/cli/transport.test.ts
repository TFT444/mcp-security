import { describe, it, expect } from "vitest";
import { planTransport, planLabel } from "./transport.js";

describe("planTransport", () => {
  it("treats an https URL as a remote HTTP server", () => {
    const plan = planTransport(["https://example.com/mcp"]);
    expect(plan.kind).toBe("http");
    expect(plan.url).toBe("https://example.com/mcp");
  });

  it("uses SSE when --sse is passed with a URL", () => {
    const plan = planTransport(["https://example.com/mcp", "--sse"]);
    expect(plan.kind).toBe("sse");
    expect(plan.url).toBe("https://example.com/mcp");
  });

  it("treats a command as a local stdio server", () => {
    const plan = planTransport(["npx", "-y", "@modelcontextprotocol/server-everything"]);
    expect(plan.kind).toBe("stdio");
    expect(plan.command).toBe("npx");
    expect(plan.args).toEqual(["-y", "@modelcontextprotocol/server-everything"]);
  });

  it("labels each plan for the report header", () => {
    expect(planLabel(planTransport(["https://h/mcp"]))).toBe("https://h/mcp");
    expect(planLabel(planTransport(["node", "server.js"]))).toBe("node server.js");
  });
});
