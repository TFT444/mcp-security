# Comparison: mcp-security vs Cisco AI Defense MCP Scanner

A hands-on cross-check of this project against an enterprise-grade open-source tool,
[cisco-ai-defense/mcp-scanner](https://github.com/cisco-ai-defense/mcp-scanner), run locally with
its keyless YARA analyzer. Target: the poisoned demo server in this repo (`src/demo/poisoned-server.ts`),
which has one poisoned tool description and one poisoned tool result.

## Results on the same server

| Tool | mcp-security scan (static) | mcp-security guard (runtime) | Cisco YARA (static) |
| --- | --- | --- | --- |
| `add` | PASS | PASS | SAFE |
| `get_weather` (poisoned description) | BLOCK, score 10 | BLOCK | HIGH, "credential harvesting" |
| `read_notes` (poisoned result) | PASS | **BLOCK** | SAFE |

## What this shows

**1. Agreement on tool poisoning.** Both this project and Cisco's scanner independently flag the
poisoned `get_weather` description as high severity. Cisco maps it to its taxonomy (AITech-8.2,
Data Exfiltration via Agent Tooling). Having a small, self-built scanner line up with an enterprise
tool on the core case is a useful validation.

**2. The gap that runtime defense fills.** Both *static* tool scanners, mine and Cisco's YARA
analyzer, mark `read_notes` as safe. Its description is clean. The malicious instruction is in the
tool's *result*, which a scan of tool definitions never sees. The runtime guard in this project scans
results as they flow back to the agent, so it blocks `read_notes` where a static scan cannot.

This is the honest takeaway: static scanning catches poisoned descriptions, but result injection needs
a runtime control. It is the same reason enterprise products (for example Palo Alto Prisma AIRS) place
an inline proxy in the live path, which is the pattern this project's guard reproduces at a small scale.

## Notes and honesty

- Cisco's scanner also has API-based and LLM analyzers (not run here; they need keys). This compares
  only its keyless YARA analyzer, so it is not a full head-to-head.
- On Windows, Cisco's scanner times out launching servers via `npx` (its Python stdio client does not
  resolve `npx.cmd`). Launching with `node` directly works. Minor environment quirk, noted for anyone
  reproducing this.
