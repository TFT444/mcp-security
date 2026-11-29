/**
 * Choose how to reach an MCP server from the CLI arguments.
 *
 * People run MCP servers two ways, and this supports both:
 *  - a local process over stdio:   scan node server.js   /   scan npx -y @scope/server
 *  - a remote server over HTTP:    scan https://host/mcp   (add --sse for the older SSE transport)
 */

import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";

export interface TransportPlan {
  kind: "http" | "sse" | "stdio";
  url?: string;
  command?: string;
  args?: string[];
}

/** Decide the transport from argv. Pure, so it is easy to test without a network. */
export function planTransport(argv: string[]): TransportPlan {
  const useSse = argv.includes("--sse");
  const rest = argv.filter((a) => a !== "--sse");
  const first = rest[0];

  if (first && /^https?:\/\//i.test(first)) {
    return { kind: useSse ? "sse" : "http", url: first };
  }
  return { kind: "stdio", command: first, args: rest.slice(1) };
}

/** A short human label for the report header. */
export function planLabel(plan: TransportPlan): string {
  if (plan.kind === "stdio") return [plan.command, ...(plan.args ?? [])].join(" ");
  return plan.url ?? "";
}

type AnyTransport = StdioClientTransport | StreamableHTTPClientTransport | SSEClientTransport;

/** Build the concrete transport from a plan. */
export function buildTransport(plan: TransportPlan): AnyTransport {
  if (plan.kind === "http") return new StreamableHTTPClientTransport(new URL(plan.url!));
  if (plan.kind === "sse") return new SSEClientTransport(new URL(plan.url!));
  return new StdioClientTransport({ command: plan.command!, args: plan.args ?? [] });
}
