# Changelog

All notable changes to this project are documented here.

## Unreleased

### Added
- Detection engine for tool poisoning and result injection with a 0 to 10 threat score.
- Fail-closed runtime guard (`GuardedClient`) that drops poisoned tools and blocks injected results.
- Offensive `scan` CLI supporting local (stdio), npx, and remote (HTTP/SSE) servers.
- Red-team attack corpus covering poisoning, shadowing, evasion, over-permission, and rug pulls.
- Measurement study harness and a run across 6 real published MCP servers (`research/`).
- Benchmark against Cisco AI Defense's open-source scanner (`npm run compare`).
- Live dashboard and a paced attack-vs-defense theater scene.

### Changed
- Narrowed the model-instruction rule to secrecy only, after the study surfaced a false positive on
  legitimate "you must call X first" guidance (Context7).
