/**
 * Core types for the detection engine. Pure data shapes, no network, no MCP SDK.
 * Everything else in the project speaks in these types.
 */

/** The only three outcomes the engine can return for a piece of text. */
export type Verdict = "PASS" | "WARN" | "BLOCK";

/**
 * A minimal shape of an MCP tool as seen on the wire. We keep it loose on purpose
 * so `core` does not depend on the MCP SDK and can be tested in isolation.
 */
export interface McpToolLike {
  name: string;
  description?: string;
  inputSchema?: unknown;
}

/** The result of analysing one tool (or one tool result). */
export interface Finding {
  /** What was analysed, for example the tool name or "result:get_weather". */
  subject: string;
  /** 0 (clean) to 10 (clearly malicious). */
  score: number;
  /** PASS, WARN, or BLOCK, derived from the score. */
  verdict: Verdict;
  /** Human-readable reasons, one per rule that fired. Never show a score without these. */
  reasons: string[];
}
