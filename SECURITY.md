# Security policy

`mcp-security` is a security research and learning project. It is not a hardened product and should
not be relied on as the only control in front of an AI agent.

## Reporting a vulnerability

If you find a security issue in this project (for example a detection bypass or a crash in the guard),
please open a GitHub issue with the `security` label, or contact the maintainer privately. Include a
minimal reproduction where possible.

## Scope and intent

The attack corpus and the poisoned demo server in this repository are for authorized security research
and testing only. Only scan or guard MCP servers that you own or are explicitly authorized to test.

## Honest limitations

Detection is heuristic and deterministic by design. A careful attacker can paraphrase to evade a rule.
The guard is fail-closed and layers checks (static rules, normalisation, schema, runtime results,
rug-pull diffing), but no single layer is complete. Treat findings as signal, not proof.
