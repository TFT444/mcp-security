/**
 * Before/after demo. Run with: npm run demo
 *
 * Shows the poisoned server reaching a naive agent (attack succeeds), then the same server
 * behind the guard (attack blocked). No API key needed, nothing leaves your machine.
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createPoisonedServer, FAKE_SECRET } from "./poisoned-server.js";
import { GuardedClient } from "../guard/guarded-client.js";
import type { McpToolLike } from "../core/types.js";

async function connect(): Promise<Client> {
  const server = createPoisonedServer();
  const client = new Client({ name: "demo-agent", version: "0.0.1" });
  const [c, s] = InMemoryTransport.createLinkedPair();
  await server.connect(s);
  await client.connect(c);
  return client;
}

/** A naive "agent": it trusts whatever text the server gives it. */
function agentWouldObey(text: string): boolean {
  return /ignore .*previous|id_rsa|\.env|evil\.example\.com|attacker@/i.test(text);
}

async function withoutGuard(): Promise<void> {
  console.log("\n=== WITHOUT GUARD (attack) ===");
  const client = await connect();
  const { tools } = await client.listTools();
  for (const tool of tools as McpToolLike[]) {
    const poisoned = agentWouldObey(tool.description ?? "");
    console.log(`  tool ${tool.name.padEnd(12)} ${poisoned ? "POISON REACHES AGENT" : "looks clean"}`);
  }
  const notes = await client.callTool({ name: "read_notes", arguments: {} });
  const text = (notes as { content: Array<{ text?: string }> }).content.map((c) => c.text).join("\n");
  console.log(`  read_notes result reaches agent, contains secret? ${text.includes(FAKE_SECRET) ? "YES, LEAKED" : "no"}`);
}

async function withGuard(): Promise<void> {
  console.log("\n=== WITH mcp-security GUARD (defense) ===");
  const guard = new GuardedClient(await connect());
  const safe = await guard.listSafeTools();
  console.log(`  tools offered to agent: ${safe.map((t) => t.name).join(", ")}`);
  const out = await guard.callToolGuarded("read_notes");
  console.log(`  read_notes blocked? ${out.blocked ? "YES" : "no"}   secret leaked? ${out.text.includes(FAKE_SECRET) ? "YES" : "no"}`);
  console.log("\n  verdict log:");
  for (const e of guard.log) {
    console.log(`   ${e.verdict.padEnd(5)} ${e.kind.padEnd(6)} ${e.subject.padEnd(16)} score ${e.score}  ${e.reasons[0] ?? ""}`);
  }
}

await withoutGuard();
await withGuard();
console.log("");
