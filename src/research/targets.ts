/**
 * Curated list of real, published MCP servers to scan for the measurement study.
 *
 * Safety: scanning a server means running it. These are reputable, widely-used, open-source
 * servers run locally. For a larger run against unknown third-party servers, each should be run
 * inside a disposable sandbox (see research/README). Add more targets here to grow the dataset.
 */

export interface Target {
  id: string;
  /** npx package or command, shown in the report. */
  label: string;
  kind: "stdio" | "http";
  command?: string;
  args?: string[];
  url?: string;
  note?: string;
}

export const TARGETS: Target[] = [
  {
    id: "everything",
    label: "@modelcontextprotocol/server-everything",
    kind: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-everything"],
    note: "official reference test server",
  },
  {
    id: "filesystem",
    label: "@modelcontextprotocol/server-filesystem",
    kind: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-filesystem", "."],
    note: "official filesystem server (allow-list enforced at runtime)",
  },
  {
    id: "memory",
    label: "@modelcontextprotocol/server-memory",
    kind: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-memory"],
    note: "official knowledge-graph memory server",
  },
  {
    id: "sequential-thinking",
    label: "@modelcontextprotocol/server-sequential-thinking",
    kind: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-sequential-thinking"],
    note: "official sequential-thinking server",
  },
  {
    id: "playwright",
    label: "@playwright/mcp",
    kind: "stdio",
    command: "npx",
    args: ["-y", "@playwright/mcp@latest", "--headless"],
    note: "Microsoft Playwright MCP, browser automation tools (keyless)",
  },
  {
    id: "context7",
    label: "@upstash/context7-mcp",
    kind: "stdio",
    command: "npx",
    args: ["-y", "@upstash/context7-mcp"],
    note: "Upstash Context7 docs server (keyless)",
  },
];
