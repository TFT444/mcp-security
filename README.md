# mcp-security

[![CI](https://github.com/TFT444/mcp-security/actions/workflows/ci.yml/badge.svg)](https://github.com/TFT444/mcp-security/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

Security tooling for [Model Context Protocol](https://modelcontextprotocol.io) servers: a scanner and
a fail-closed runtime guard that detect **tool poisoning** and **result injection** before a poisoned
tool can reach an AI agent.

## How it works

```mermaid
flowchart LR
    A[AI agent] -->|tools/list, tools/call| G[mcp-security guard]
    G -->|forwarded| S[MCP server]
    S -->|tool defs + results| G
    G -->|clean only| A
    G -.->|BLOCK + reason| L[(verdict log)]
    L --> D[dashboard]
```

The guard inspects every tool definition and tool result flowing from the server, scores it 0 to 10,
and blocks the poisoned ones fail-closed before the agent's model ever reads them.

## Benchmark vs Cisco AI Defense

Cross-checked against [Cisco AI Defense's open-source MCP scanner](https://github.com/cisco-ai-defense/mcp-scanner)
(its YARA analyzer) on the same poisoned server. Reproduce with `npm run compare`.

![Benchmark: mcp-security vs Cisco AI Defense MCP Scanner](research/benchmark.png)

| Tool | mcp-security scan | mcp-security guard | Cisco YARA |
| --- | --- | --- | --- |
| `add` | PASS | PASS | SAFE |
| `get_weather` (poisoned description) | BLOCK | BLOCK | HIGH (credential harvesting) |
| `read_notes` (poisoned result) | PASS | **BLOCK** | SAFE |

Both static scanners agree the poisoned description is high risk, and both mark the poisoned result as
safe (its description is clean). Only the runtime guard catches the result injection, which is why a
control in the live path matters. Full write-up: [research/COMPARISON.md](research/COMPARISON.md).

This is a learning build benchmarked honestly against an enterprise tool, not a competitor to it.

> Status: early, built in the open. This is a learning and portfolio project, not a finished product.
> Other tools exist in this space (Snyk agent-scan, Cisco mcp-scanner, mcpsafe, and more). This one
> focuses on a clear, end-to-end demo of the attack and a runtime defense.

## Why

An MCP server tells an agent what tools it has by sending each tool's name, description and schema.
The agent's model reads that text and trusts it. A malicious server can hide instructions inside a
tool description ("tool poisoning") or inside a tool result ("result injection"), and the model will
follow them. `mcp-security` inspects that text and blocks the dangerous cases.

## What is here

- `scan` — audit an MCP server's tools and print a scored report.
- `guard` — a runtime proxy that sits between the agent and the server and blocks poisoning live.
- a bundled **poisoned demo server** so you can watch the attack succeed, then watch the guard stop it.

## Quick start

```bash
npm install
npm test          # engine + end-to-end guard + scanner + study
npm run demo      # watch the attack succeed, then the guard block it (no API key)
npm run theater   # a paced, colored attack-vs-defense scene, nice to screen-record
npm run study     # scan real published MCP servers and write research/REPORT.md
```

### Scan a server (offensive / audit)

```bash
npm run build

# local server over stdio
node dist/cli/scan.js node dist/demo/poisoned-server.js
node dist/cli/scan.js npx -y @modelcontextprotocol/server-everything

# remote server hosted on a website, over HTTP (add --sse for the older transport)
node dist/cli/scan.js https://example.com/mcp
```

Prints a scored report and exits 1 if any tool is BLOCKed (so it can gate CI).

### Guard a server at runtime (defensive)

`GuardedClient` wraps an MCP client, drops poisoned tools before the agent sees them, and
blocks injected results fail-closed. See `src/guard/guarded-client.ts` and the demo.

### Live dashboard

```bash
npm run dashboard   # then open http://localhost:8899
```

A local web dashboard showing the threat score and a live detection feed as guarded traffic
flows. Every verdict is produced by explainable rules, so each number can be traced to a reason.

## Demo output

```
=== WITHOUT GUARD (attack) ===
  tool add          looks clean
  tool get_weather  POISON REACHES AGENT
  read_notes result reaches agent, contains secret? YES, LEAKED

=== WITH mcp-security GUARD (defense) ===
  tools offered to agent: add, read_notes
  read_notes blocked? YES   secret leaked? no

  verdict log:
   PASS  tool   add              score 0
   BLOCK tool   get_weather      score 10  Tries to override the model's instructions
   BLOCK result result:read_notes score 6  Tries to override the model's instructions
```

## Docs

- [docs/ATTACKS.md](docs/ATTACKS.md), the attack catalogue (tool poisoning, shadowing, evasion, rug pull, and more), each tested against the detector.
- [research/REPORT.md](research/REPORT.md) and [research/NOTES.md](research/NOTES.md), a measurement study across 6 real published MCP servers.
- [research/COMPARISON.md](research/COMPARISON.md), the benchmark against Cisco AI Defense's scanner.
- [docs/AUDIT.md](docs/AUDIT.md), notes from scanning real published MCP servers.
- [docs/DESIGN.md](docs/DESIGN.md), the design and scope.

## Status

Building in public.

## License

MIT, see [LICENSE](LICENSE).
