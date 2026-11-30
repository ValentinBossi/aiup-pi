# Architecture

## Goals

1. Installing one npm package gives an agent whose primary expertise is the AI Unified Process.
2. Existing pi users get the same through `pi install`.
3. The AIUP methodology stays upstream: aiup-pi adapts it to pi but does not fork it.

## Decisions

### Two packages

| Package | Role | Depends on pi as |
|---|---|---|
| `@bss/pi-aiup` | pi package: skills, extension, vendored AIUP files | `peerDependency` (pi provides itself to packages; bundling a copy breaks its module mapping) |
| `@bss/aiup-agent` | CLI `aiup` | `dependency` (it installs pi) |

A single package cannot serve both: as a pi package it must not depend on pi, as a CLI it must.

### The CLI starts pi instead of embedding it

`aiup` runs pi's own binary with `-e <path of @bss/pi-aiup>` and passes every other argument through. It uses only
pi's documented command line, so pi's interactive UI, sessions, log-in, updates, and subcommands work unchanged and
pi upgrades need no code change here. pi's management subcommands (`install`, `update`, `mcp`, …) run without the
extension. `PI_SELF_UPDATE_COMMAND` points `aiup update` at this package.

The alternatives were rejected: the SDK (`createAgentSession`) would mean rebuilding the interactive UI, and a source
fork of pi (`piConfig.name`) would mean maintaining a fork.

### aiup is a separate app

`aiup` sets `PI_CODING_AGENT_DIR` to `~/.aiup/agent` (or `AIUP_AGENT_DIR`), removes `PI_CODING_AGENT_SESSION_DIR`, and
overrides `PI_SELF_UPDATE_COMMAND`. Everything pi keeps per user (settings, auth, sessions, packages, extensions,
skills, prompts, themes, MCP servers, global `AGENTS.md`/`SYSTEM.md`) therefore lives apart from an installed pi, in
both directions. The one user-level location pi reads outside its configuration directory, the cross-agent
`~/.agents/skills`, is excluded by the settings created on the first start. Project files are deliberately shared.

### Vendored, unmodified upstream skills

The AIUP skills are copied from a pinned commit of the AIUP Marketplace (`upstream.json`,
`scripts/sync-aiup.mjs`) and committed. They are never edited: every difference between Claude Code and pi is handled
by the extension's system prompt section (`extensions/aiup/prompt.ts`). That keeps updates a mechanical sync, keeps
the Apache-2.0 attribution simple, and makes `--check` in CI able to prove the files are untouched.

Only the maintained plugins are vendored: `aiup-core` and the layer plugins. The deprecated combined stack plugins
are not.

### Layer skills are opt-in per project

pi lists every loaded skill's description in the system prompt. Core plus all layer plugins would be over 50 skills,
so only `aiup-core` loads by default and the extension adds layer skills from `.pi/aiup.json` in the
`resources_discover` event. That file can only select among the bundled plugins, so reading it before project trust
cannot load foreign code.

### MCP servers are not configured automatically

The layer plugins declare documentation MCP servers (context7, JavaDocs, Playwright, …). Connecting to third-party
services or starting `npx` processes should be the user's choice, so `/aiup-mcp` prints the `pi mcp add` commands
instead.

### No sub-agent

pi has no built-in sub-agents. The AIUP coverage skills already describe a fallback for such hosts (run the
`uc-coverage-layered` checklist inline, read-only); the system prompt points the agent at it. A real sub-agent tool is
a possible later improvement.

## Host adaptation (Claude Code → pi)

| Upstream assumption | On pi |
|---|---|
| `/requirements` slash commands | Extension commands forwarding to `/skill:requirements` |
| Sub-agent `uc-coverage-layered` | Checklist run inline; absolute path given in the prompt |
| Globs like `**/agents/...` find plugin files | The prompt names the AIUP plugin root to search |
| `TodoWrite` | Markdown checklist in the reply |
| `~/.claude/plugins` to discover layer skills | The prompt names `<root>/<plugin>/skills` |
| `python3` scripts | `python3`, or `python`/`py` on Windows |
