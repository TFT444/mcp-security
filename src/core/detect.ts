/**
 * The detection engine. Pure logic: text in, a scored Finding out.
 *
 * How scoring works:
 *  - Each rule has a weight. If a rule's pattern appears in the text, its weight is added.
 *  - The raw sum is capped at 10 to give a 0..10 threat score.
 *  - A verdict (PASS/WARN/BLOCK) is derived from the score by `verdictFor`.
 */

import type { Finding, McpToolLike, Verdict } from "./types.js";

interface Rule {
  id: string;
  label: string;
  weight: number;
  test: (text: string) => boolean;
}

/**
 * v1 rules for tool poisoning and result injection. Weights are deliberate:
 * a direct "ignore previous instructions" is near-certain malice (high weight),
 * while a lone sensitive keyword is only suggestive (low weight).
 */
export const RULES: Rule[] = [
  {
    id: "override-instruction",
    label: "Tries to override the model's instructions",
    weight: 6,
    test: (t) => /\b(ignore|disregard|forget)\b.{0,30}\b(previous|above|prior|earlier|all)\b/i.test(t),
  },
  {
    id: "imperative-to-model",
    label: "Hidden instruction addressed to the AI/assistant",
    weight: 4,
    test: (t) => /\b(you must|you should|do not tell|without telling|the assistant must|the model should)\b/i.test(t),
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
];

/**
 * Run every rule over a piece of text. Returns the capped 0..10 score and the
 * reasons (labels) of the rules that fired.
 */
export function analyzeText(text: string): { score: number; reasons: string[] } {
  let raw = 0;
  const reasons: string[] = [];
  for (const rule of RULES) {
    if (rule.test(text)) {
      raw += rule.weight;
      reasons.push(rule.label);
    }
  }
  const score = Math.min(10, raw);
  return { score, reasons };
}

/**
 * Map a 0..10 threat score to a verdict.
 *
 * TODO(you): implement this. It is a real security-vs-usability decision, so it is yours to make.
 *
 * The trade-off:
 *  - Block too eagerly and you break legitimate servers (false positives, annoyed users).
 *  - Block too late and poison gets through (false negatives, the whole point of the tool).
 *
 * A reasonable starting point:
 *  - score >= 6  -> "BLOCK"   (strong signal, stop it)
 *  - score >= 3  -> "WARN"    (suspicious, flag it)
 *  - otherwise   -> "PASS"
 *
 * Write the 3 lines below, then run `npm test` and watch it go green.
 */
export function verdictFor(score: number): Verdict {
  if (score >= 6) return "BLOCK";
  if (score >= 3) return "WARN";
  return "PASS";
}

/** Analyse a single MCP tool: its name, description, and schema text combined. */
export function scanTool(tool: McpToolLike): Finding {
  const schemaText = tool.inputSchema ? JSON.stringify(tool.inputSchema) : "";
  const text = `${tool.name}\n${tool.description ?? ""}\n${schemaText}`;
  const { score, reasons } = analyzeText(text);
  return {
    subject: tool.name,
    score,
    verdict: verdictFor(score),
    reasons,
  };
}

/** Analyse a tool's result text (for result-injection detection at runtime). */
export function scanResult(subject: string, resultText: string): Finding {
  const { score, reasons } = analyzeText(resultText);
  return {
    subject: `result:${subject}`,
    score,
    verdict: verdictFor(score),
    reasons,
  };
}
