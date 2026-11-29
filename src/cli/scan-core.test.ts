import { describe, it, expect } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createPoisonedServer } from "../demo/poisoned-server.js";
import { scanClient, serverThreatScore, formatReport } from "./scan-core.js";

async function connected(): Promise<Client> {
  const server = createPoisonedServer();
  const client = new Client({ name: "scan-test", version: "0.0.1" });
  const [c, s] = InMemoryTransport.createLinkedPair();
  await server.connect(s);
  await client.connect(c);
  return client;
}

describe("scanClient (the scanner)", () => {
  it("flags the poisoned tool as BLOCK and the clean tool as PASS", async () => {
    const findings = await scanClient(await connected());
    const byName = Object.fromEntries(findings.map((f) => [f.subject, f]));
    expect(byName["get_weather"].verdict).toBe("BLOCK");
    expect(byName["add"].verdict).toBe("PASS");
  });

  it("reports the server threat score as its worst tool", async () => {
    const findings = await scanClient(await connected());
    expect(serverThreatScore(findings)).toBeGreaterThanOrEqual(6);
  });

  it("renders a report that names the blocked tool", async () => {
    const findings = await scanClient(await connected());
    const report = formatReport("demo", findings);
    expect(report).toContain("get_weather");
    expect(report).toContain("BLOCK");
    expect(report).toContain("HIGH RISK");
  });
});
