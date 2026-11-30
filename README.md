# aiup-pi

[![CI](https://github.com/ValentinBossi/aiup-pi/actions/workflows/ci.yml/badge.svg)](https://github.com/ValentinBossi/aiup-pi/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@bss/aiup-agent)](https://www.npmjs.com/package/@bss/aiup-agent)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

**The [AI Unified Process](https://unifiedprocess.ai) for the [pi](https://github.com/earendil-works/pi) coding agent.**

aiup-pi turns pi into an AI Unified Process expert: a specification-first, use-case-driven agent that takes a
project from the vision through requirements, entity model, use cases, implementation, tests, and acceptance —
and still handles any other coding task.

> aiup-pi is a community project. It is not the official AI Unified Process and is not endorsed by its author.
> The AIUP skills are vendored unchanged from the
> [AI Unified Process Marketplace](https://github.com/AI-Unified-Process/marketplace) by Simon Martinelli
> (Apache-2.0). See [NOTICE](NOTICE).

## Packages

| Package | For whom | Install |
|---|---|---|
| [`@bss/aiup-agent`](packages/aiup-agent) | Anyone: a ready AIUP agent, pi included | `npm install -g @bss/aiup-agent`, then `aiup` |
| [`@bss/pi-aiup`](packages/pi-aiup) | People who already use pi | `pi install npm:@bss/pi-aiup` |

`aiup` is a separate app: it keeps its own configuration in `~/.aiup/agent` (log-ins, models, settings, sessions,
packages, extensions, skills, MCP servers) and never reads or changes an installed pi's `~/.pi/agent`. See
[Separation from pi](#separation-from-pi).

## Quick start

Requirements: Node.js 22.19 or later, and Python 3 for the bundled AIUP scripts (spec lint, validation,
coverage reports).

```bash
npm install -g @bss/aiup-agent
cd my-project
aiup            # first time: /login to choose a model provider
```

Write `docs/vision.md` (a few paragraphs on what the system is for), then:

```text
/requirements             Inception: requirements catalog and glossary from the vision
/entity-model             Elaboration: entity model with an ER diagram
/aiup-layers flyway jooq spring-boot vaadin
/stack                    Elaboration: the technical layers of the project
/use-case-diagram         Elaboration: actors and use cases
/use-case-spec UC-001     Construction: one use case specification
/use-case-implement UC-001
/use-case-test UC-001
/next                     at any time: what to do next and why
```

## What aiup-pi adds to pi

- **The AIUP skills.** All `aiup-core` skills load by default. Layer skills (Spring Boot, jOOQ, JPA, Flyway, Vaadin,
  Angular, Playwright, Drizzle, NestJS, Next.js, Blazor/.NET) load per project once you select them with
  `/aiup-layers`, so the prompt stays small.
- **Slash commands as in Claude Code.** `/requirements`, `/use-case-spec UC-001`, `/next`, … are aliases of pi's
  `/skill:<name>`.
- **An AIUP-aware system prompt.** The agent knows the process, its rules (no assumptions for specification gaps,
  status lines are people's decisions), and the state of your `docs/`.
- **Host adaptation.** The upstream skills are written for Claude Code. aiup-pi tells the agent where the AIUP plugin
  files are, that pi has no sub-agents (the coverage audits run their checklist inline, as the skills describe for
  such hosts), and to ignore Claude Code paths.
- **Project status** in the footer, such as `AIUP · Construction · UC 2/5 Done · 1 OQ open`.

| Command | Purpose |
|---|---|
| `/aiup` | Project state, installed AIUP version, commands |
| `/aiup-layers [name...\|none]` | Show or select the layer plugins of this project (saved in `.pi/aiup.json`) |
| `/aiup-mcp` | The `pi mcp add` commands for the optional documentation servers of the active layers |

## Separation from pi

| | `aiup` (@bss/aiup-agent) | an installed `pi` |
|---|---|---|
| Configuration, log-ins, sessions | `~/.aiup/agent` | `~/.pi/agent` |
| Your own skills | `~/.aiup/agent/skills/<name>/SKILL.md` | `~/.pi/agent/skills` |
| Extensions, prompts, themes | `~/.aiup/agent/extensions`, `prompts`, `themes` | `~/.pi/agent/...` |
| Packages and MCP servers | `aiup install ...`, `aiup mcp add ...` | `pi install ...`, `pi mcp add ...` |
| Cross-agent skills `~/.agents/skills` | excluded (see below) | loaded |

- Log in once in each: `/login`.
- Put a skill folder with a `SKILL.md` into `~/.aiup/agent/skills/` and it is available in `aiup` only (`/reload` in a running
  session).
- `AIUP_AGENT_DIR` moves the configuration elsewhere. Variables meant for pi (`PI_CODING_AGENT_DIR`,
  `PI_CODING_AGENT_SESSION_DIR`, `PI_SELF_UPDATE_COMMAND`) do not affect `aiup`.
- pi loads the cross-agent folder `~/.agents/skills` whatever its configuration directory is. The settings `aiup` creates
  on its first start exclude it; remove that entry from `~/.aiup/agent/settings.json` to use those skills in `aiup` too.
- Files that belong to a project are read by both, as by any agent: `AGENTS.md`, `.pi/settings.json`, `.pi/skills`,
  `.agents/skills`, and `.pi/aiup.json`.

## How it works

```text
aiup (CLI, @bss/aiup-agent)
 └─ starts pi with -e @bss/pi-aiup
     ├─ skills:     aiup/aiup-core/skills            (manifest)
     ├─ extension:  extensions/aiup/index.ts
     │   ├─ resources_discover → layer skills from .pi/aiup.json
     │   ├─ before_agent_start → AIUP section in the system prompt
     │   ├─ session_start / agent_settled → footer status
     │   └─ commands: /<skill>, /aiup, /aiup-layers, /aiup-mcp
     └─ aiup/       vendored AIUP Marketplace plugins, pinned in upstream.json
```

The upstream skills are never edited. `npm run sync` copies them from the commit pinned in
[`upstream.json`](upstream.json); a scheduled workflow proposes updates as pull requests. See
[docs/architecture.md](docs/architecture.md).

## Development

```bash
npm install
npm run check          # lint, typecheck, tests
npm run sync:check     # vendored AIUP files match upstream.json
node packages/aiup-agent/bin/aiup.js     # run the local build
pi -e ./packages/pi-aiup                 # or load the package into an installed pi
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/releasing.md](docs/releasing.md).

## License

[Apache-2.0](LICENSE). The vendored AIUP files keep their own [LICENSE](packages/pi-aiup/aiup/LICENSE) and
[NOTICE](packages/pi-aiup/aiup/NOTICE). pi is a separate dependency under the MIT license.
