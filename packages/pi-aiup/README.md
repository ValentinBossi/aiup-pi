# @bss/pi-aiup

**The [AI Unified Process](https://unifiedprocess.ai) as a [pi](https://github.com/earendil-works/pi) package.**
It makes pi an AIUP expert: the AIUP skills, slash commands as in Claude Code, an AIUP-aware system prompt, and the
project status in the footer.

```bash
pi install npm:@bss/pi-aiup          # for all projects
pi install -l npm:@bss/pi-aiup       # for this project only (.pi/settings.json)
```

Prefer a ready-made agent? `npm install -g @bss/aiup-agent` and run `aiup`.

## Use

Write `docs/vision.md`, then run `/requirements`, `/entity-model`, `/stack`, `/use-case-diagram`,
`/use-case-spec UC-001`, `/use-case-implement UC-001`, `/use-case-test UC-001` — or `/next` whenever you are unsure.

| Command | Purpose |
|---|---|
| `/<skill> [args]` | Every `aiup-core` skill, for example `/use-case-spec UC-001` (same as `/skill:use-case-spec UC-001`) |
| `/aiup` | Project state, AIUP version, commands |
| `/aiup-layers [name...\|none]` | Select the layer plugins of this project, for example `/aiup-layers flyway jooq spring-boot vaadin` |
| `/aiup-mcp` | `pi mcp add` commands for the optional documentation servers of the active layers |

Layer plugins: angular, blazor-dotnet, drizzle, flyway, jooq, jpa, nestjs, nextjs, playwright, spring-boot,
vaadin. The selection is stored in `.pi/aiup.json`:

```json
{ "layers": ["flyway", "jooq", "spring-boot", "vaadin"] }
```

The bundled AIUP scripts need Python 3.

## License

A community project, not the official AI Unified Process. Apache-2.0. The files in `aiup/` are the unmodified
AI Unified Process Marketplace by Simon Martinelli (Apache-2.0) with their own LICENSE and NOTICE.
