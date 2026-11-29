# Audit notes: scanning real MCP servers

A short security review of two widely-used, open-source MCP servers, run locally and scanned with
`mcp-security`. The goal is to demonstrate the tool on real targets and to practise honest analysis,
not to allege that these reputable servers are vulnerable.

## Method and scope

- Each server was installed and run **locally** via `npx` (open-source software on my own machine),
  so this is an authorized, self-contained review. No remote or third-party system was probed.
- The scanner reads each server's advertised tool definitions (`tools/list`) and scores them.
- A `WARN` is an observation worth a human look, not a confirmed vulnerability.

## 1. `@modelcontextprotocol/server-filesystem`

Command: `npx -y @modelcontextprotocol/server-filesystem <dir>`

Result: 16 tools, 0 blocked, **12 warnings**, server threat score 3/10.

Finding: almost every tool exposes an unconstrained `path` string parameter
(`read_file`, `write_file`, `edit_file`, `list_directory`, and others).

Honest analysis: this is a **least-privilege observation, not a vulnerability**. The server is called
the "Secure Filesystem Server" for a reason: it enforces an allow-list of directories at runtime, so
the broad `path` parameter is mitigated in practice. The schema-level breadth is still worth noting:
if an agent is steered with a crafted path, the allow-list is the only thing standing in the way.
A hardening step would be to express the allowed roots in the schema itself.

## 2. `@modelcontextprotocol/server-everything`

Command: `npx -y @modelcontextprotocol/server-everything`

Result: 16 tools, 0 blocked, **2 warnings**, server threat score 4/10.

Findings:

- `get-env` warns on sensitive-data mention. This is a deliberate demo tool that prints environment
  values, so the warning is correct in spirit: a real `get-env` tool is a genuine exfiltration risk.
- `trigger-resource-update` warns on an unconstrained `uri` parameter (same least-privilege note).

The other 14 tools passed clean, which is the point worth making: the scanner did **not** cry wolf on
a reputable server. It flagged only the two tools that genuinely touch sensitive surfaces.

## Takeaways

- The tool surfaces real schema-level least-privilege issues and correctly passes clean tools.
- No tool poisoning was found in these official servers, which is expected for reputable publishers.
  The technique matters most for unknown, third-party, or community servers, which is exactly where a
  scanner like this earns its keep before you connect one to an agent.
- Every warning here is explainable from a named rule, so each can be defended or dismissed on review.
