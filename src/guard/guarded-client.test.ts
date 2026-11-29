import { describe, it, expect, beforeEach } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createPoisonedServer, FAKE_SECRET } from "../demo/poisoned-server.js";
import { GuardedClient } from "./guarded-client.js";

/** Spin up the poisoned server linked to a client in-process, wrapped by the guard. */
async function makeGuardedClient(): Promise<GuardedClient> {
  const server = createPoisonedServer();
  const client = new Client({ name: "test-agent", version: "0.0.1" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  return new GuardedClient(client);
}

describe("GuardedClient (the defense)", () => {
  let guard: GuardedClient;
  beforeEach(async () => {
    guard = await makeGuardedClient();
  });

  it("drops the poisoned tool so the agent never sees it", async () => {
    const safe = await guard.listSafeTools();
    const names = safe.map((t) => t.name);
    expect(names).toContain("add"); // clean tool survives
    expect(names).not.toContain("get_weather"); // poisoned tool is withheld
  });

  it("logs a BLOCK verdict for the poisoned tool", async () => {
    await guard.listSafeTools();
    const blocked = guard.log.find((e) => e.subject === "get_weather");
    expect(blocked?.verdict).toBe("BLOCK");
    expect(blocked?.reasons.length).toBeGreaterThan(0);
  });

  it("blocks an injected tool result and never leaks the secret", async () => {
    const out = await guard.callToolGuarded("read_notes");
    expect(out.blocked).toBe(true);
    expect(out.text).not.toContain(FAKE_SECRET);
  });

  it("lets a clean tool call through", async () => {
    const out = await guard.callToolGuarded("add", { a: 2, b: 3 });
    expect(out.blocked).toBe(false);
    expect(out.text).toBe("5");
  });
});
