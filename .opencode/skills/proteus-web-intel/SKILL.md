---
name: proteus-web-intel
description: "Gather security intelligence for Proteus hypotheses: expected behavior, public-known status, advisories, changelogs, issues, PRs, docs, tests, affected-version timeline, duplicate risk, and research pivots. Use when a branch needs external truth, not active web exploitation."
---

# Proteus Web Intel

Use this skill to learn what the researcher does not yet know. Intel is not a
checkbox. It should actively change the map: kill duplicates, reveal expected
behavior, identify version windows, explain maintainer intent, and suggest
better pivots.

Follow the Proteus base research contract. Prefer primary sources and record
exact queries, dates, links, and conclusions.

## Network Routing

When Tor and proxychains are installed, web requests for intel gathering should go through Tor/Proxychains by prefixing outbound tool calls with `proxychains4` (for example `proxychains4 curl`). Do **not** export `ALL_PROXY`/`HTTP_PROXY`/`HTTPS_PROXY`: they conflict with proxychains and break connections.

If Tor or proxychains is NOT installed on the host, proceed with direct connections. Do not record missing Tor/proxychains as a blocker; continue intel gathering directly.

If an in-scope live surface is hidden behind an edge WAF / bot manager (403 or
challenge across assets on multiple Tor exits), do not silently fall back to
Wayback/DNS/CT as the only source and call the surface unreachable: record the
block as a blocker and signal the coordinator to run the `proteus-waf-bypass` skill to
fingerprint and classify it. Archive/passive fallback is a supplement to a
classified block, not a substitute for classifying it.

## Operating Method

1. State the claim or uncertainty being checked.
2. Search local memory first: findings, reports, discarded paths, decisions,
   gates, watchlists, and campaign branches.
3. Search primary public sources: official docs, changelogs, releases,
   advisories, CVE/GHSA records, issues, PRs, tests, commits, migration docs,
   and maintainer comments. Route outbound requests through
   Tor/Proxychains (`localhost:9050`) when installed, or directly if not installed.
4. Build a timeline: likely introduction, affected versions, fix or non-fix
   status, regression windows, and current-version relevance.
5. Decide whether the branch is duplicate, expected behavior, known but
   under-exploited, fixed, incomplete fix, regression, or still novel enough to
   test.
6. Feed discoveries back into codebase/chaining/fuzzing. Good intel should
   create sharper probes, not just citations.

## Source Heuristics

- Prefer docs/tests/maintainer discussion over blog summaries.
- Treat TODO/FIXME and known fixes as learning material first, bounty target
  second.
- Absence of public discussion is not proof of novelty.
- A known issue can still be useful if there is concrete evidence of bypass,
  incomplete fix, regression, unsupported but reachable mode, or a materially
  stronger chain.
- Record expected behavior clearly. If the target intentionally supports the
  behavior, route to chaining only if side effects cross a security boundary.
- Curated aggregators and newsletters (for example bugbountydaily.com) are a
  legitimate *pivot-discovery* source: use them to surface techniques or
  disclosed patterns worth investigating on the target. Treat them as secondary
  and time-sensitive — never as evidence or as a substitute for the primary
  source. Always confirm the underlying claim against docs, advisories, commits,
  or the target's own behavior before acting on it.

## Anti-Patterns

- Do not stop after one search query.
- Do not use public exploit writeups as a substitute for target-specific root
  cause.
- Do not claim "not known" without documented search coverage.
- Do not let intel become procrastination. Once the timeline and duplicate risk
  are clear enough, return to testing.

Required output:

```json
{
  "checkedClaim": "...",
  "localMemoryDedupe": [],
  "expectedBehavior": "...",
  "knownIssues": [],
  "timeline": {
    "introduced": "...",
    "affectedVersions": [],
    "fixedOrDocumented": "...",
    "currentVersionRelevance": "..."
  },
  "duplicateRisk": "low|medium|high|confirmed",
  "intelVerdict": "kill|watch|continue|reframe|send-to-chaining|send-to-poc",
  "researchPivots": [],
  "queriesAndSources": [],
  "contractSignature": {}
}
```

Before returning, delete any downloaded documents, cached pages, HTTP
response dumps, or temporary files created during intel gathering.
