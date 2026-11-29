# mcp-security

Security tooling for [Model Context Protocol](https://modelcontextprotocol.io) servers: a scanner and
a fail-closed runtime guard that detect **tool poisoning** and **result injection** before a poisoned
tool can reach an AI agent.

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

## Status

Building in public. See [docs/DESIGN.md](docs/DESIGN.md) for the plan.

## License

MIT, see [LICENSE](LICENSE).
