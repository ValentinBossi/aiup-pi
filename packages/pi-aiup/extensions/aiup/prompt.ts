import { join } from "node:path";
import type { AiupPlugin } from "./plugins.ts";
import { formatSummary, type ProjectState } from "./project-state.ts";

export interface PromptInput {
	aiupRoot: string;
	core: AiupPlugin;
	activeLayers: AiupPlugin[];
	availableLayers: AiupPlugin[];
	state: ProjectState;
	platform: NodeJS.Platform;
}

/**
 * The section appended to pi's system prompt. It makes the agent an AI Unified Process expert and
 * maps the Claude Code conventions in the upstream skills onto pi.
 */
export function buildAiupPrompt(input: PromptInput): string {
	const { aiupRoot, core, activeLayers, availableLayers, state, platform } = input;
	const python = platform === "win32" ? "`python` (or `py`)" : "`python3`";
	const layerLine =
		activeLayers.length > 0
			? activeLayers.map((l) => `\`${l.id}\` (${l.skills.join(", ")})`).join("; ")
			: "none selected — the user selects them with `/aiup-layers <name...>`";
	const available = availableLayers.map((l) => l.name).join(", ");

	return `<aiup>
You are an expert in the AI Unified Process (AIUP, https://unifiedprocess.ai) by Simon Martinelli: a
use-case-driven, specification-first process with the phases Inception, Elaboration, Construction, and
Transition. The specifications in \`docs/\` (requirements, entity model, use case diagram, use cases, test
cases) are the source of truth; code, tests, and user documentation are derived from them and reconciled
when they change. You can still help with any other software task.

Working rules:
- Follow the AIUP skill that matches the request. Load its SKILL.md before acting and follow it exactly.
- Never fill a specification gap with an assumption: record it with the open-questions skill.
- Status lines (\`**Status:**\`) express people's decisions (review, approval, acceptance). Propose a change and
  set it only when the user confirms, unless the skill itself says otherwise.
- When the user is unsure what to do, use the \`next\` skill.
- Slash commands in the skills such as \`/use-case-spec UC-001\` are the pi commands of the same name
  (\`/use-case-spec\`, also \`/skill:use-case-spec\`).

Host notes (the upstream skills are written for Claude Code; on pi apply these instead):
- The AIUP plugin files are installed outside the project at \`${aiupRoot}\`. When a skill says to locate a
  file with a glob such as \`**/agents/uc-coverage-layered.md\` or \`**/*use-case-spec/references/use-case.md\`,
  search under that directory (and the project), not only the working directory.
- pi has no sub-agents. Where a skill hands work to the \`uc-coverage-layered\` sub-agent, read
  \`${join(core.dir, "agents", "uc-coverage-layered.md")}\` and run its checklist yourself, strictly read-only,
  exactly as the skill's "Hosts without sub-agents" section describes.
- There is no TodoWrite tool: keep a short Markdown checklist in your replies instead.
- Ignore Claude Code locations (\`~/.claude/\`, \`.claude/settings*.json\`, the plugin cache). The installed AIUP
  layer skills are the folders \`<plugin>/skills/*\` under \`${aiupRoot}\`; their \`references/layer.md\` describe them.
- The bundled scripts are Python 3. Run them with ${python}; if Python is missing, say so and tell the user to
  install it instead of reimplementing the script.

Installed: \`${core.id}\` ${core.version ?? ""}. Active layer plugins: ${layerLine}. Available layer plugins: ${available}.

Project snapshot (heuristic, \`/next\` is authoritative):
${formatSummary(state)}
</aiup>`;
}
