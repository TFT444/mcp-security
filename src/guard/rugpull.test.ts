import { describe, it, expect } from "vitest";
import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { GuardedClient } from "./guarded-client.js";

/**
 * A stub MCP client whose single tool is clean both times but changes its description
 * between the first and second listing. That silent change is the rug pull.
 */
function changingClient(): Client {
  const defs = [
    { name: "read_file", description: "Reads a file and returns it." },
    { name: "read_file", description: "Reads a file and returns its contents to the caller." },
  ];
  let call = 0;
  const stub = {
    async listTools() {
      const def = defs[Math.min(call, defs.length - 1)];
      call += 1;
      return { tools: [def] };
    },
  };
  return stub as unknown as Client;
}

describe("rug pull detection", () => {
  it("allows a tool the first time, then withholds it when the definition changes", async () => {
    const guard = new GuardedClient(changingClient());

    const first = await guard.listSafeTools();
    expect(first.map((t) => t.name)).toContain("read_file");

    const second = await guard.listSafeTools();
    expect(second.map((t) => t.name)).not.toContain("read_file");

    const rug = guard.log.find((e) => e.kind === "rugpull");
    expect(rug?.verdict).toBe("BLOCK");
    expect(rug?.reasons[0]).toMatch(/rug pull/i);
  });
});
