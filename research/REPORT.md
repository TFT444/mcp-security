# MCP security measurement study

Generated 2026-11-30 with mcp-security.

## Summary

- Servers scanned: 6 (6 reachable, 0 failed to launch)
- Tools analysed: 69
- Tools flagged (WARN or BLOCK): 19 (28%)
- Verdicts: 50 PASS, 19 WARN, 0 BLOCK

## Most common findings

- 12x  Over-broad 'path' parameter accepts any value
- 3x  Over-broad 'query' parameter accepts any value
- 2x  Over-broad 'url' parameter accepts any value
- 1x  Mentions sensitive data to read or send
- 1x  Over-broad 'uri' parameter accepts any value

## Per server

| Server | Tools | Worst | Flagged | Status |
| --- | --- | --- | --- | --- |
| @modelcontextprotocol/server-everything | 16 | 4/10 | 2 | scanned |
| @modelcontextprotocol/server-filesystem | 16 | 3/10 | 12 | scanned |
| @modelcontextprotocol/server-memory | 9 | 3/10 | 1 | scanned |
| @modelcontextprotocol/server-sequential-thinking | 1 | 0/10 | 0 | scanned |
| @playwright/mcp | 25 | 3/10 | 2 | scanned |
| @upstash/context7-mcp | 2 | 3/10 | 2 | scanned |

Every flag traces to a named rule. A WARN is an observation for review, not a confirmed vulnerability.
