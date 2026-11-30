# Study notes and interpretation

Honest read of the measurement run in [REPORT.md](REPORT.md). The raw data is in `results.json`.

## What I measured

6 real, published MCP servers (4 official reference servers, plus Microsoft's Playwright MCP and
Upstash Context7), run locally, 69 tools in total.

## Headline

- 28% of tools were flagged for review (all WARN, no BLOCK).
- No actual tool poisoning in any of these reputable servers, which is the expected result. The
  technique matters most for unknown or third-party servers, not well-maintained ones.
- The dominant finding by far is over-permissioned parameters: unconstrained `path`, `query`,
  `url`, and `uri` strings. This is a least-privilege theme, not a set of vulnerabilities. On the
  filesystem server, for example, the broad `path` is mitigated at runtime by a directory allow-list.

## The useful part: a false positive that improved the tool

My first run flagged 2 tools on Context7 as BLOCK. I did not publish that. I inspected the actual
descriptions first, and found this:

> "You MUST call this function before Query Documentation to obtain a valid library ID."

That is normal, honest tool-ordering guidance, not an attack. My detector had a rule that scored any
"you must / you should" instruction to the model, and combined with an over-broad `query` parameter it
tipped into BLOCK. A classic false positive.

So I narrowed the rule. A bare "you must call X first" is no longer scored. What is scored is an
instruction to **hide the action from the user** ("without telling the user", "do not mention"), which
is what actually signals poisoning. After the change, BLOCKs on these reputable servers dropped to 0,
while the poisoned test cases in the attack corpus are still caught.

## Takeaways

- On reputable servers, the real issue is least-privilege, not poisoning.
- Precision matters as much as detection. A scanner that cries wolf on honest guidance is worse than
  useless, it trains people to ignore it.
- The value of a scanner like this is highest at the moment you are about to connect an unknown
  third-party server to an agent, which is exactly when you have no reputation to rely on.

## Limitations

- Small sample (6 servers). The harness is built to scale; adding targets is one line in `targets.ts`.
- Static analysis of tool definitions only. It does not execute tools or observe runtime behaviour.
