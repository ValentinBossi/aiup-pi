# @bss/aiup-agent

**An [AI Unified Process](https://unifiedprocess.ai) agent for the terminal**: the
[pi](https://github.com/earendil-works/pi) coding agent with AIUP built in.

```bash
npm install -g @bss/aiup-agent
cd my-project
aiup
```

Needs Node.js 22.19 or later, and Python 3 for the bundled AIUP scripts. On the first start, choose a model
provider with `/login`.

`aiup` accepts every pi option and subcommand (`aiup -p "..."`, `aiup --model ...`, `aiup mcp add ...`) but is a separate app:
it keeps its own configuration in `~/.aiup/agent` and never touches an installed pi. Add your own skills for `aiup` in
`~/.aiup/agent/skills/<name>/SKILL.md`. `aiup --version` shows the versions of this package, the AIUP extension, and pi;
`aiup update` updates this package.

Commands, layer selection, and how it works: see the
[@bss/pi-aiup](https://www.npmjs.com/package/@bss/pi-aiup).

A community project, not the official AI Unified Process. Apache-2.0; includes the AI Unified Process Marketplace by
Simon Martinelli (Apache-2.0). See NOTICE.
