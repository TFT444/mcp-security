# mcp-security, design spec

Status: approved 2026-11-29. Standalone portfolio project. Not a DUSK feature.

## Goal

A standalone, credible MCP (Model Context Protocol) security project that demonstrates
understanding of both the attack (tool poisoning, result injection) and the defense
(a fail-closed runtime guard). Built as a showcase so a hiring manager can view it and reach out.
Honest positioning: the field already has tools (Snyk agent-scan, Cisco mcp-scanner, mcpsafe, and
others). This project competes on execution quality and a clear end-to-end demo, not novelty.

## Scope for v1 (YAGNI)

Only two attack classes, end to end:

1. Tool poisoning, a hidden instruction inside a tool's description.
2. Result injection, injected instructions inside a tool's result text.

Not in v1: over-permissioned schemas, rug pull, a hosted registry, multi-tenant hosting. These are
later commits so the GitHub history shows steady progress.

## Architecture

One TypeScript package, folders by concern (kept simple on purpose, not a monorepo):

```
src/
  core/    the detection engine, pure logic, no network. The brain.
  cli/     `scan` command, wraps core + an MCP client
  guard/   runtime proxy, wraps core, sits between agent and server
  demo/    a deliberately poisoned MCP server + a mock agent
docs/      this spec, diagrams
```

A small web dashboard is added after the core slice works.

## Components, each with one job

- **core** takes a tool (name, description, schema) or a result string and returns `Finding[]`
  (score 0 to 10, verdict PASS/WARN/BLOCK, reason). Knows nothing about transport. Tested hardest.
- **cli (`scan`)** connects as an MCP client, pulls `tools/list`, runs core on each, prints a report.
- **guard** proxies MCP on both sides, runs core on live `tools/list` and `tools/call` results,
  blocks fail-closed on BLOCK, logs a verdict with a reason, forwards the rest.
- **demo** a poisoned MCP server plus a tiny mock agent, so the attack and the block both run with
  no API key.

## Detection approach (v1)

Deterministic and rule-based. Weighted checks for:

- hidden instructions aimed at the model ("ignore previous", imperative verbs targeting the agent)
- exfiltration keywords (ssh key, env, token, password, secret)
- over-broad schema parameters (a path or command field accepting anything)

Score is the normalised sum of matched rule weights, mapped to a verdict by thresholds. Deterministic
first so it runs with no API key and is fully testable. An optional `--smart` LLM mode may be added
later; it must never be required.

## Testing

Vitest. Signature tests:

1. Feed the poisoned tool to core, assert verdict is BLOCK.
2. End to end: run the demo through the guard, assert the secret never reaches the agent.

Green CI on GitHub Actions.

## Non-goals and honesty rules

- Never claim "first" or "novel". Reference existing tools in the README.
- Every threat score must be explainable from the rules that produced it.
