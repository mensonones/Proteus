# Proteus in Muse

Proteus supports [Muse](https://muse.ai), Meta's personal agent, as a
first-class install surface alongside Codex, Claude Code, and OpenCode.

Muse has no native Proteus plugin mechanism and no Proteus MCP wiring.
Instead, Muse discovers **custom skills**: `SKILL.md` folders under
`~/workspace/custom-skills/`. The Muse surface therefore mirrors the
OpenCode install pattern (`proteus opencode install|doctor`) with a
dedicated installer:

```bash
proteus muse install
proteus muse doctor
```

## Install

Install the CLI first (Node.js 24 or newer), as with every other surface:

```bash
npm install -g https://codeload.github.com/Vyntra-Research/Proteus/tar.gz/refs/heads/main
proteus --version
proteus muse install
proteus muse doctor
```

`proteus muse install` writes into `~/workspace/custom-skills/` by default
(override with `--skills-dir <path>` or the `PROTEUS_MUSE_SKILLS_DIR`
environment variable):

- `proteus/SKILL.md` — the Muse coordinator skill. It teaches the Muse
  agent to drive the Proteus CLI runtime and `.vros` memory, delegate
  bounded specialist fronts to Muse subagents, enforce validation gates,
  and only research authorized targets.
- `proteus-*/SKILL.md` and the review skills — the packaged specialist
  skills, installed under the same names as the OpenCode surface
  (`proteus-chaining`, `proteus-codebase-research`, `proteus-fuzzing`,
  `proteus-poc-exploit`, `proteus-web-intel`, `proteus-web-research`,
  `proteus-checkpoint`, `proteus-waf-bypass`, `proteus-mobile-reversing`,
  `defensive-security-review`, and the other review skills), including
  their `scripts/` and `references/` resources where packaged.
- `proteus/references/templates/` — the research templates (base contract,
  heuristic vocabulary, report draft, and friends).
- `proteus/references/runtime.md` — a generated pointer recording the
  absolute path of this installation's `dist/cli.js`, so the coordinator
  can invoke the runtime as `node "<path>/dist/cli.js" <command>` even
  when no `proteus` bin is on PATH.

Existing files are never overwritten silently: identical files are skipped,
differing files are skipped with an advisory, and `--force` refreshes them.
Symlinked skill directories are left alone. Re-run
`proteus muse install --force` after moving or upgrading Proteus so the
runtime pointer stays accurate.

`proteus muse doctor` reports the skills directory, installed and missing
skills, whether the coordinator declares `name: proteus`, the runtime CLI
path and whether it exists, and the Node.js version. It exits through the
normal JSON result shape used by `proteus opencode doctor`.

Installing the skills does not initialize target memory. That stays a
per-target step the coordinator runs with `proteus init --root <target>`.

## Use

Ask Muse for Proteus research in plain language, for example:

```text
Use Proteus to initialize continuous vulnerability research for this repository.
Use Proteus to plan the next high-ROI research round for this codebase.
Use Proteus to validate this candidate with realistic PoC gates and negative controls.
```

Muse loads the `proteus` custom skill, recovers or initializes `.vros`
state through the CLI, maps high-ROI surfaces, and delegates bounded
specialist fronts to its own subagents — each with a role codename, the
matching specialist skill, recovered context, an expected artifact, kill
criteria, and a stop condition. The coordinator keeps ownership of memory,
ROI, validation gates, and kill/promote decisions, and independently
verifies subagent claims before recording them as evidence.

## Limits

- **No native plugin, no MCP.** The coordinator drives the CLI through
  Muse's shell tool. Muse may ask the user to approve shell commands;
  that approval flow is part of the surface, not something to route around.
- **Chimera is out of scope here.** Chimera co-agents are OpenCode-backed
  and optional everywhere; Muse subagents fill the specialist-front role
  on this surface. Nothing in the Muse install requires OpenCode, Tor, or
  proxychains.
- **Authorized targets only.** The coordinator skill restricts research to
  codebases the user owns or is explicitly authorized to test, and asks
  before probing anything else.
- **Skills are snapshots.** Installed skills are copies. Upgrading Proteus
  does not update them until `proteus muse install --force` is re-run;
  `proteus muse doctor` shows what is installed.
