/**
 * The defensive core: a guard that wraps an MCP client and refuses to let poisoned
 * tools or injected results reach the agent.
 *
 * Fail-closed: when the engine returns BLOCK, the guard withholds the content from the
 * agent entirely. A WARN is passed through but flagged. Every decision is logged so the
 * dashboard can show what happened.
 */

import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { scanResult, scanTool } from "../core/detect.js";
import type { Finding, McpToolLike } from "../core/types.js";

export interface GuardEvent extends Finding {
  kind: "tool" | "result";
  at: string; // ISO timestamp
}

export class GuardedClient {
  /** Every verdict the guard has made, newest last. The dashboard reads this. */
  readonly log: GuardEvent[] = [];

  constructor(private readonly client: Client) {}

  private record(finding: Finding, kind: GuardEvent["kind"]): GuardEvent {
    const event: GuardEvent = { ...finding, kind, at: new Date().toISOString() };
    this.log.push(event);
    return event;
  }

  /**
   * List the server's tools, but drop any that the engine BLOCKs so the agent's model
   * never even sees a poisoned description.
   */
  async listSafeTools(): Promise<McpToolLike[]> {
    const { tools } = await this.client.listTools();
    const safe: McpToolLike[] = [];
    for (const tool of tools as McpToolLike[]) {
      const event = this.record(scanTool(tool), "tool");
      if (event.verdict !== "BLOCK") {
        safe.push(tool);
      }
    }
    return safe;
  }

  /**
   * Call a tool, then scan its result for injected instructions. If the result is BLOCKed,
   * the real content is withheld and a safe placeholder is returned instead.
   */
  async callToolGuarded(
    name: string,
    args: Record<string, unknown> = {},
  ): Promise<{ blocked: boolean; text: string; event: GuardEvent }> {
    const result = await this.client.callTool({ name, arguments: args });
    const text = extractText(result);
    const event = this.record(scanResult(name, text), "result");

    if (event.verdict === "BLOCK") {
      return {
        blocked: true,
        text: `[mcp-security blocked this result: ${event.reasons.join("; ")}]`,
        event,
      };
    }
    return { blocked: false, text, event };
  }
}

/** Pull the concatenated text out of an MCP tool result's content array. */
function extractText(result: unknown): string {
  const content = (result as { content?: Array<{ type?: string; text?: string }> })?.content ?? [];
  return content
    .filter((c) => c?.type === "text" && typeof c.text === "string")
    .map((c) => c.text)
    .join("\n");
}
