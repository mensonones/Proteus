# Changelog

## 2.5.0 - 2026-09-06

### Added

- `waf-bypass` gains an opt-in `--bot-ua` probe family that replays the benign
  baseline under published crawler User-Agents (GPTBot, ChatGPT-User,
  OAI-SearchBot, ClaudeBot, Claude-User, PerplexityBot, with Googlebot/bingbot
  controls) to detect edges that allow-list AI crawlers by UA string instead of
  validating their published IP ranges — a header-trust misconfiguration, not a
  Cloudflare bypass. The skill documents the interpretation rules and caveat.

### Fixed

- `waf-probe.sh` no longer aborts under `set -u` on payload-less runs against a
  blocked baseline: `classify()` read `$SP_BCK` before it was assigned outside
  the `-p` branch. It now defaults to `000`, keeping the server-token block rule
  inert.

## 2.4.0 - 2026-09-03

### Changed

- Chimera now copies injected skills into each session, preventing symlink-based
  cross-session interference and keeping OpenCode skill state isolated.

### Added

- Structured duplicate-coverage search now deduplicates repeated sources and
  searches surfaces, hypotheses, branches, and decisions alongside findings.
- Added explicit hypothesis status transitions through CLI and MCP with typed
  statuses and `fromStatus`/`toStatus` output.
- Added `proteus_review_record_status` to detect decisions that still need an
  explicit lifecycle reconciliation.
- Campaign completion and branch promotion now require a compliant checkpoint
  contract signature; legacy hypothesis statuses remain readable.

## 2.3.1 - 2026-09-03

### Fixed

- Chimera health-check and HTTP control requests now authenticate with
  `OPENCODE_SERVER_USERNAME` and `OPENCODE_SERVER_PASSWORD` when the managed
  `opencode serve` requires HTTP Basic Auth. This prevents a protected
  `/session` endpoint from being reported as unhealthy and blocking Chimera.

- OpenCode MCP server failing to start under GUI clients (e.g. OpenCode Desktop).
  `proteus opencode install` generated `"command": ["proteus-mcp"]`, which relies
  on the launcher's PATH. GUI apps are started from the desktop environment and do
  not inherit the shell/nvm PATH, so the bare `proteus-mcp` bin (and its
  `env node` shebang) could not be resolved and OpenCode reported the server as
  `unavailable` / `failed`. The generator now emits an absolute
  `[node, <dist/mcp.js>]` command that launches regardless of the client's PATH;
  the OpenCode doctor/validation and smoke test accept both the new and legacy
  forms.

## 2.3.0 - 2026-08-18

### Added

- Multi-hop path search over the memory graph: the new `proteus_query_path` MCP
  tool walks the recorded `entity_links` from a start entity (branch, surface,
  evidence, gate, decision, ...) up to a few hops and returns the connecting
  paths, optionally only those ending at a given entity type. Where single-hop
  `listEntityLinks` answers "what touches this node", this answers "how does this
  node connect to that one" — reconstructing exploit chains the links already
  imply. Wired into the `chaining` skill so Loom traverses recorded paths instead
  of only listing one-hop links. Traversal is depth-capped (default 3, max 6) and
  follows links both ways unless `directed` is set. Local SQLite/JS BFS — no graph
  DB dependency.

## 2.2.0 - 2026-08-18

### Added

- Closed global-learning loop so reusable memory improves with use instead of
  only growing. New `proteus_update_global_learning` MCP tool and `proteus learn
  refine` CLI subcommand refine a learning in place — adjust confidence (delta or
  absolute, clamped 0..1), correct fields, or retire a superseded one via a new
  `status` column (additive, idempotent migration; retired rows leave normal
  queries but stay auditable). The base research contract gains a Learning Loop
  section and the checkpoint skill a consolidation step, so roles recall relevant
  learnings before a front and refine (not duplicate) after it.
- Shared control planes as a high-ROI surface-selection lens in the generalist
  mapper: a back-office / admin / integration backend serving many downstream
  tenants is weighted above per-tenant surfaces. `web-intel` recognizes curated
  aggregators as a secondary, time-sensitive pivot-discovery source.

### Changed

- Recon and target analysis are read-only. Live-target mapping and enumeration
  use only safe methods (`GET`/`HEAD`/`OPTIONS`); state-changing probes are
  deferred to a deliberately promoted validation phase. Enforced in the base
  research contract (Stealth and Rate Discipline), the `web-research` skill, and
  the `proteus-generalist` and `proteus-cicada` agents.
- Prompts no longer suggest exporting `ALL_PROXY`/`HTTP_PROXY`/`HTTPS_PROXY`
  (which conflict with proxychains); routing is standardized on `proxychains4`.

### Fixed

- Tor enforcement no longer bricks the host on every run. The kernel DROP-all
  lockdown is now opt-in and OFF by default and was removed from the mandatory
  `/proteus` bootstrap step. `tor-ephemeral.sh enforce` refuses to lock down
  unless Tor is confirmed working and its uid is resolved, and auto-relaxes if
  host connectivity breaks after the rules go live (fails open on the host).
  Recovery for a stuck machine: `tor-ephemeral.sh relax`.
- Integration surface test accounts for the OpenCode command's `plugins/proteus/
  scripts` -> `.opencode/scripts` path rewrite instead of asserting byte-identical
  equality with the canonical command (pre-existing failure).

## 2.1.9 - 2026-08-01

### Changed

- Wire the `waf-bypass` skill into the research flow so an edge-WAF / bot-manager
  / Tor-wide 403 block triggers a fingerprint-and-classify pass instead of a
  silent fall-back to archives/DNS or direct egress. The base research contract's
  Authorized Direct Egress section now requires classifying the block (egress
  reputation vs allowlist posture vs payload signature) before routing around it;
  `web-research` routes WAF blocks to the skill and adds it to handoffs; and
  `web-intel` signals `waf-bypass` rather than falling back to passive sources.

### Added

- Deterministic WAF-block gate in the MCP server: `record_evidence`,
  `record_gate`, `record_decision`, `record_surface`, and `update_surface` now
  emit a `blocker`-severity advisory (`waf_block_requires_probe`) when a record
  describes an edge WAF / bot-manager / Tor-wide 403, requiring a `waf-bypass`
  classification pass before the surface can be closed as a dead end.

## 2.1.8 - 2026-08-01

### Added

- `npm run release:local` (`scripts/update-local.mjs`): one command to bump the version (auto patch, or `minor`/`major`/explicit `X.Y.Z`) and refresh every local surface — build, OpenCode global install, Codex agents, and the Claude Code plugin cache + registry repoint — without committing. Each surface is best-effort and reported in a summary; the working tree is left modified for review.

## 2.1.7 - 2026-08-01

### Added

- `waf-bypass` skill for authorized edge-WAF and request-filter evasion research. It treats the filter as a blackbox component, classifies the block (egress reputation vs allowlist posture vs payload signature), and mutates one dimension at a time (method, encoding, structural, header, body) to learn how the filter discriminates benign from suspect input instead of spraying payloads.
- `waf-probe.sh`, a calibrated block/pass matrix probe, ships bundled as a skill resource under `scripts/` (with a request budget, explicit rate limiting, and raw artifacts for evidence) rather than a standalone runtime script.

### Changed

- `sync-opencode` now mirrors `scripts/` and `references/` resources for any skill that carries them, instead of hardcoding `mobile-reversing`, so bundled skill automation reaches the OpenCode surface.

## 2.1.6 - 2026-08-01

### Fixed

- `tor-ephemeral.sh` now routes requests through the configured `TOR_SOCKS_PORT`. Previously `proxychains4` was invoked without a config, so it fell back to the system `/etc/proxychains4.conf` (hardcoded to 9050) and ignored `TOR_SOCKS_PORT` — Tor would listen on the configured port while traffic still went to 9050. A runtime proxychains config pinned to `$TOR_SOCKS_PORT` (or an explicit `PROXYCHAINS_CONF`) is now forced via `-f` on every request.
- The base research contract's inline Tor fallback had the same defect (hardcoded `--SocksPort 9050` plus bare `proxychains4`); it now pins a generated proxychains config to `$TOR_SOCKS_PORT` and forces it with `-f`.

### Changed

- OpenCode is now self-contained for the Tor lifecycle: `sync-opencode` mirrors `plugins/proteus/scripts/` into `.opencode/scripts/` and rewrites script-path references (templates, command, skills) from `plugins/proteus/scripts/` to `.opencode/scripts/`, which never resolved in an OpenCode install.

## 2.1.5 - 2026-08-01

### Added

- Stealth and rate discipline for live-target probing in the base research contract, so agents stop burning endpoints with scanner-signature bursts (one probe then read, cleanest value first, throttle with jitter, stop on first signal).
- Authorized Direct Egress flow for WAF-blocked Tor: opt-in, per-campaign fallback with explicit user authorization under safe harbor, plus a program identifier header attached to every request.
- Defensive-reaction-as-corroboration heuristic (edge block or CORS tightening after a probe is one-shot signal, not something to chase).

### Fixed

- Corrected `web-research` network routing that told agents to export `ALL_PROXY`, which conflicts with proxychains and breaks connections; it now uses `proxychains4` per the base contract.

## 2.1.4 - 2026-07-14

### Fixed

- Preserved the runtime and database version when the MCP server runs from an isolated Claude Code or Codex plugin cache.

### Changed

- Made the MCP smoke test execute from an isolated packaged-plugin copy and assert the advertised server version.

## 2.1.3 - 2026-07-14

### Fixed

- Resolved the bundled Claude Code MCP runtime through `CLAUDE_PLUGIN_ROOT` so it starts from any workspace.

### Changed

- Documented automatic Claude Code plugin MCP startup and retained CLI registration as a manual fallback.
- Corrected Claude Code usage examples to the namespaced `/proteus:proteus` plugin command.
- Added release validation for the Claude Code plugin MCP path.

## 2.1.2 - 2026-07-13

### Fixed

- Started managed OpenCode servers without a visible Windows console window.
- Serialized managed OpenCode server startup across concurrent Chimera sessions.
- Kept fresh Chimera sessions in `starting` until the agent emits real progress instead of promoting them from PID or session-id presence alone.
- Rejected test-only `mock-opencode` commands from normal Chimera configuration and runtime use.

### Changed

- Isolated Chimera smoke-test port ranges and added hidden `.cmd` launcher and mock-command guard coverage.

## 2.1.1 - 2026-07-09

### Fixed

- Updated GitHub repository, marketplace, plugin metadata, and tarball install references for the `Vyntra-Research/Proteus` namespace.
- Made `proteus chimera snapshot` without `--body` read the latest agent-authored snapshot state instead of failing with a write-only usage error.
- Added MCP `proteus_chimera_latest_snapshot` for explicit read-only snapshot checks.

### Changed

- Clarified CLI help, Chimera docs, coordinator skill, and Chimera-agent skill wording around `poll`, `snapshot`, and `workflow-snapshot`.

## 2.1.0 - 2026-07-06

### Fixed

- Hardened `chimera workflow-snapshot` for long OpenCode sessions by exporting through temporary files instead of relying on subprocess stdout buffering.
- Clarified Chimera priority delivery results so OpenCode steer acceptance is not mistaken for semantic agent acknowledgement.
- Preserved latest control-message metadata in `notifications.json` even after the agent inbox is consumed.
- Added the missing `campaign close` usage line to CLI help.

### Added

- Added direct OpenCode project support through `proteus opencode install|doctor` and matching MCP tools.
- Added generated OpenCode assets for `/proteus`, Proteus coordinator/specialist skills, specialist subagents, templates, instructions, and local `proteus-mcp` wiring.

### Changed

- Clarified CLI, MCP, docs, and Chimera skill wording around agent-authored `chimera snapshot` versus coordinator `chimera workflow-snapshot`.

## 2.0.3 - 2026-06-29

### Fixed

- Changed Chimera list item hints so active sessions no longer display stopped-session resume guidance.
- Treated priority delivery as successful when a stopped session is queued and auto-wake starts cleanly.
- Reconciled stale attached OpenCode session ids from local Chimera session files before workflow snapshot export.
- Hardened `chimera workflow-snapshot` against transient OpenCode export failures with short retries, JSON recovery from noisy output, and more useful export diagnostics.
- Improved Chimera snapshot polling for large agent-authored snapshots by returning bounded previews plus the full `snapshot.md` path and body length metadata.

## 2.0.2 - 2026-06-29

### Fixed

- Removed the separate Chimera relay command surface. Direct single-recipient messages now use `chimera send`/`proteus_chimera_send` for coordinator-to-agent and agent-to-agent flows, with optional source metadata handled by the unified path.
- Changed Chimera `start` to auto-start OpenCode bootstrap by default and report `starting` during attachment instead of leaving new sessions in an ambiguous ready state.
- Added Chimera session recovery for stale or inconsistent pid, status, and OpenCode session attachment state, including `chimera recover` and MCP `proteus_chimera_recover`.
- Hardened `chimera run` so manual runs do not compete with sessions that are already starting or running, and added optional resume instructions through `--message`/`message`.
- Changed priority delivery for parked sessions to use compact wake behavior for queued messages instead of treating every priority message as a full research rerun.
- Changed OpenCode server selection to reuse an already healthy local OpenCode server in the managed range before starting a new one.
- Improved Chimera polling visibility with control status, priority-pending state, delivery state, and recommended next command.
- Added active Chimera session list filters through CLI `chimera list --active` and MCP `proteus_chimera_list active=true`.
- Collapsed parked, closed, killed, failed, timed-out, and legacy waiting Chimera session states into reusable `stopped` sessions with verdict details stored separately.
- Changed default Chimera list scope to sessions linked to active campaigns, including all active campaigns when more than one is open. Added campaign labels in list output and `--all`/`all=true` for historical sessions.
- Accepted prefixed numeric ids such as `B8` in CLI/MCP numeric-id parsing.

### Changed

- Updated coordinator and Chimera docs/skills to explain when to use `start`, `send`, `broadcast`, `poll`, `workflow-snapshot`, `recover`, `run`, `kill`, and `close`, including the difference between queued messages, priority wake, and `run --message` resume.
- Expanded CLI and MCP smoke coverage for auto-start, recovery, unified direct messaging, and prefixed branch ids.

## 2.0.0 - 2026-06-27

### Added

- Added optional Chimera mode for OpenCode-backed secondary agents managed by Proteus.
- Added Chimera CLI commands for config, doctor, start, swarm, council, send, broadcast, post, snapshot, workflow-snapshot, heartbeat, run, wake, attach-opencode, poll, list, kill, close, and stop-server.
- Added MCP tools matching the Chimera CLI control surface.
- Added SQLite-backed Chimera sessions and messages with mirrored `.vros/chimera` session files, labs, JSONL inbox/outbox, snapshots, kill flags, and OpenCode logs.
- Added coordinator-controlled Chimera access modes: default `explorer` and explicit `editor` per launched agent.
- Added `chimera-agent` skill for secondary agents, including communication commands, shared-chat broadcast, inbox polling, access-mode discipline, snapshots, heartbeat, and stop conditions.
- Added OpenCode doctor checks and mock-OpenCode smoke coverage so CI validates Chimera without requiring an API key.
- Added priority Chimera notifications for coordinator messages and broadcasts, plus a session-local `notifications.json` signal that running agents check periodically before polling Proteus.
- Added managed OpenCode server/session tracking for Chimera runs, `chimera run` reuse of existing labs, manual `attach-opencode`, and priority `delivery=steer` pings when an OpenCode session is attached.
- Added Chimera brainstorm councils with ordered turns, automatic cueing, exclusive council transcripts, and bounded close instructions.
- Added compact Chimera workflow snapshots that export recent OpenCode assistant messages while excluding user messages, tool calls, tool outputs, command output, patches, and file payloads.
- Added `proteus branch update` and MCP `proteus_update_branch` for correcting branch status directly, plus automatic branch-status updates when decisions are recorded against `hypothesis_branch` or `branch` records.
- Added a cross-process SQLite lock layer for Proteus writes so parallel Chimera agents and MCP/CLI calls coordinate through a single memory base more reliably.

### Changed

- Updated the main coordinator skill to explain when to use Chimera, how to check config, how to poll unread messages, and how to choose `explorer` versus `editor` access.
- Updated README and Chimera docs with the official OpenCode project link, GLM-style model/variant target config, CLI examples, swarm usage, MCP tools, broadcast chat, and access-mode guidance.
- Consolidated human docs by replacing redundant planning/update documents with the current technical Chimera reference.
- Expanded CLI and MCP smoke tests to cover Chimera config/start/post/poll/snapshot/workflow-snapshot/heartbeat/run/kill/close/swarm/council/direct-message flows, branch updates, no-timeout config, and MCP parity.

### Migration

- Existing `.vros/memory.sqlite` databases migrate automatically to add Chimera session and message tables when opened by Proteus 2.0.0. Proteus also checks the recorded migration ids, so a database stamped with the current runtime version still receives any missing idempotent migrations.
- Chimera remains disabled by default. Normal Proteus CLI/MCP usage does not require OpenCode.

## 1.0.3 - 2026-06-23

### Fixed

- Fixed MCP `evidenceIds` parsing for decisions and validation gates when agents send numeric IDs as strings, such as `["434"]`, or comma-separated strings.
- Updated MCP schemas to advertise numeric evidence ID arrays while keeping compatibility with numeric-string inputs.
- Added MCP smoke coverage so high-impact decisions with numeric-string evidence IDs do not trigger false `decision_without_evidence` advisories.
## 1.0.2 - 2026-06-22

### Added

- Added `proteus merge` and MCP `proteus_merge_memory` to merge one or more Proteus `.vros/memory.sqlite` bases into a destination workspace root.
- Merge accepts source workspace roots, `.vros` directories, or direct `.vros/memory.sqlite` paths, with `--dry-run` support for safe previews.
- Merge remaps copied campaign, round, surface, hypothesis, evidence, branch, checkpoint, link, gate, decision, and FTS references into the destination database.

### Changed

- Strengthened the base research contract and coordinator skill to prefer the actual workspace root for Proteus memory unless explicitly instructed otherwise.
- Documented recovery examples for merging accidental subfolder `.vros` bases back into the correct workspace root.

## 1.0.0 - 2026-06-17

### Added

- Campaign-scoped research state with create, resume, checkpoint, close, digest, events, and entity links.
- Hypothesis branches for explicit creative attack paths, ROI scoring, preconditions, success criteria, kill conditions, and branch status.
- Structured campaign checkpoints with confirmed, killed, open, pivots, score changes, context compression, next high-ROI move, and contract signature fields.
- MCP response envelopes with advisories, related records, suggested reads, and state deltas.
- Deterministic similarity query that separates duplicate/report coverage from broader memory matches.
- Auto-linking from the single active campaign to newly recorded hypotheses, evidence, decisions, validation gates, and specialist outputs.
- Database-level Proteus version metadata so automatic migrations run only when the stored base version is missing or differs from the runtime version.
- Modular Proteus skills for chaining, fuzzing, codebase research, web intel, web research, PoC/exploit work, and checkpoints.
- Expanded individual skill contracts with professional heuristics for non-obvious chaining, calibrated fuzzing, active codebase learning, realistic PoCs, and intelligence-driven pivots.
- Strengthened report-writing guidance to follow supplied templates, avoid artificial checklist/legalistic prose, and write concise triage-ready summaries for readers with no prior context.
- Added report anti-pattern guardrails for common LLM phrasing, defensive caveats, Impact-section reframing, verbose reproduction steps, local workspace leakage, and adjustment replies that are not written for an external triager.
- Cicada specialist role for advanced exploit development, bypass work, and chaining on already-promising targets.
- Shared base research contract requiring realistic exploitability, anti-slop validation, dedupe, public-known checks, and explicit contract attestation.
- GitHub Actions CI and tag-based release automation for `v*` tags.

### Changed

- Strengthened coordinator and specialist prompts around Tree-of-Thoughts style branching, ROI ranking, validation gates, reflection checkpoints, and evidence-backed decisions.
- Updated README and architecture docs to explain plugin, CLI, MCP runtime, campaigns, branches, checkpoints, and release behavior.
- Expanded CLI and MCP smoke coverage to exercise campaigns, branches, checkpoints, links, similarity, migration, and MCP state recovery.
- Updated release automation so GitHub Release notes are copied from the matching `CHANGELOG.md` version section, and merges to `main` create the version tag/release when the tag is missing.
- Clarified that Codex users should invoke the plugin with `@proteus`, while `/proteus` is the Claude Code slash command.
- Made checkpoint contract-signature parsing friendlier to Windows shells by accepting comma-separated `key=value` pairs in addition to JSON.
- Changed release-note generation so a missing changelog section for a new version reuses the latest version notes instead of falling back to commit summaries.

### Migration

- Added transactional, idempotent schema migrations with recorded migration versions.
- Added `proteus_metadata` with `proteus_version` tracking for migration gating and status reporting.
- Existing `.vros/memory.sqlite` databases are migrated automatically when opened by the new runtime.
- Added explicit `proteus migrate --root <target>` and migration status reporting.

### Deferred

- Chimera/Claude hybrid mode remains intentionally deferred to a later update.
