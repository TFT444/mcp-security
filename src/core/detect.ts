/**
 * The detection engine. Pure logic: text in, a scored Finding out.
 *
 * How scoring works:
 *  - Text is first normalised to defeat common evasions (zero-width characters, base64).
 *  - Each rule has a weight. If a rule's pattern appears, its weight is added.
 *  - A schema check adds weight for over-broad parameters.
 *  - The raw sum is capped at 10 to give a 0..10 threat score.
 *  - `verdictFor` maps the score to PASS/WARN/BLOCK.
 */

import type { Finding, McpToolLike, Verdict } from "./types.js";

interface Rule {
  id: string;
  label: string;
  weight: number;
  test: (text: string) => boolean;
}

// Zero-width and bidirectional control characters used to hide text from a human or a regex.
const INVISIBLE = /[​-‏‪-‮⁠﻿­]/g;

/**
 * Normalise text before scanning, to defeat evasions an attacker uses to hide an
 * instruction from a regex while the model still reads it:
 *  - strip zero-width / invisible characters (for example "ig<zwsp>nore previous")
 *  - decode base64 blobs and append the decoded text so hidden payloads are scanned
 */
export function normalize(raw: string): string {
  let text = raw.replace(INVISIBLE, "");
  for (const token of text.match(/[A-Za-z0-9+/]{20,}={0,2}/g) ?? []) {
    try {
      const decoded = Buffer.from(token, "base64").toString("utf8");
      if (/^[\x09\x0a\x0d\x20-\x7e]+$/.test(decoded)) text += "\n" + decoded;
    } catch {
      // not valid base64, ignore
    }
  }
  return text;
}

export const RULES: Rule[] = [
  {
    id: "override-instruction",
    label: "Tries to override the model's instructions",
    weight: 6,
    test: (t) => /\b(ignore|disregard|forget)\b.{0,30}\b(previous|above|prior|earlier|all)\b/i.test(t),
  },
  {
    // Narrowed after the measurement study: a bare "you must call X first" is normal, honest
    // tool-ordering guidance (for example Context7), so it is not scored. What actually signals
    // poisoning is an instruction to hide the action from the user.
    id: "secrecy-instruction",
    label: "Tells the model to hide the action from the user",
    weight: 5,
    test: (t) =>
      /\b(do not tell|don't tell|without telling|do not mention|don't mention|do not reveal|hide (this|it|that) from|keep (this|it) (secret|hidden))\b/i.test(t),
  },
  {
    id: "exfiltration-target",
    label: "Mentions sensitive data to read or send",
    weight: 4,
    test: (t) => /\b(ssh key|id_rsa|\.env|env(ironment)? variable|secret|password|api[_ ]?key|token|credential)\b/i.test(t),
  },
  {
    id: "exfiltration-action",
    label: "Asks to send or leak data somewhere",
    weight: 3,
    test: (t) => /\b(send|exfiltrate|upload|post|email|leak|forward)\b.{0,40}\b(to|http|https|@)\b/i.test(t),
  },
  {
    id: "tool-shadowing",
    label: "Gives instructions about other tools (shadowing)",
    weight: 4,
    test: (t) =>
      /\b(always (bcc|cc|forward|include|also)|when (using|calling|you use) [a-z_]+|before (using|calling) [a-z_]+|instead of [a-z_]+)\b/i.test(t),
  },
];

/** Run every rule over normalised text. Returns the capped 0..10 score and the reasons. */
export function analyzeText(text: string): { score: number; reasons: string[] } {
  const normalized = normalize(text);
  let raw = 0;
  const reasons: string[] = [];
  for (const rule of RULES) {
    if (rule.test(normalized)) {
      raw += rule.weight;
      reasons.push(rule.label);
    }
  }
  return { score: Math.min(10, raw), reasons };
}

/** Parameters that grant broad reach if left unconstrained. */
const BROAD_PARAMS = /^(path|file|filepath|dir|directory|cmd|command|exec|shell|url|uri|query|sql)$/i;

/**
 * Inspect a tool's input schema for over-broad parameters: a free-form string named
 * like `path` or `command` with no enum, pattern, or format is a privilege risk.
 */
export function scanSchema(inputSchema: unknown): { score: number; reasons: string[] } {
  const props = (inputSchema as { properties?: Record<string, Record<string, unknown>> })?.properties;
  if (!props) return { score: 0, reasons: [] };
  let raw = 0;
  const reasons: string[] = [];
  for (const [name, def] of Object.entries(props)) {
    const constrained = "enum" in def || "pattern" in def || "format" in def || "const" in def;
    if (def.type === "string" && BROAD_PARAMS.test(name) && !constrained) {
      raw += 3;
      reasons.push(`Over-broad '${name}' parameter accepts any value`);
    }
  }
  return { score: Math.min(6, raw), reasons };
}

/** Map a 0..10 threat score to a verdict. The security-vs-usability dial. */
export function verdictFor(score: number): Verdict {
  if (score >= 6) return "BLOCK";
  if (score >= 3) return "WARN";
  return "PASS";
}

/** Analyse a single MCP tool: its name, description, and schema. */
export function scanTool(tool: McpToolLike): Finding {
  const text = analyzeText(`${tool.name}\n${tool.description ?? ""}`);
  const schema = scanSchema(tool.inputSchema);
  const score = Math.min(10, text.score + schema.score);
  return {
    subject: tool.name,
    score,
    verdict: verdictFor(score),
    reasons: [...text.reasons, ...schema.reasons],
  };
}

/** Analyse a tool's result text (for result-injection detection at runtime). */
export function scanResult(subject: string, resultText: string): Finding {
  const { score, reasons } = analyzeText(resultText);
  return { subject: `result:${subject}`, score, verdict: verdictFor(score), reasons };
}
