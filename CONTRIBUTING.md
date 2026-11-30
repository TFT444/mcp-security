# Contributing

Thanks for your interest. This is an open, learning-focused project.

## Development

```bash
npm install
npm test     # vitest
npm run lint # eslint
npm run build
```

Keep changes small and focused. Every detection rule change should come with a test (a true positive
it catches and, where relevant, a false positive it avoids). The measurement study in `research/` is a
good place to validate that a change does not regress precision on real servers.

## Guidelines

- Deterministic core: the detection engine must run with no API key. LLM-based checks stay optional.
- Explainable verdicts: every score must trace to a named rule.
- Honesty over hype: a WARN is an observation for review, not a confirmed vulnerability.
