import { join } from "node:path";
import { CONFIG_DIR_NAME, type ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { loadConfig, saveConfig } from "./config.ts";
import { AIUP_ROOT, type AiupPlugin, CORE_PLUGIN, loadPlugins, normalizeLayerId, readUpstreamLock } from "./plugins.ts";
import { formatStatus, formatSummary, readProjectState } from "./project-state.ts";
import { buildAiupPrompt } from "./prompt.ts";

/** Set when the extension is loaded twice in one process (CLI plus `pi install` of the same package). */
const LOADED = Symbol.for("@bss/pi-aiup.loaded");

export interface AiupExtensionOptions {
	/** Directory with the vendored AIUP plugins. Tests point it at a fixture. */
	aiupRoot?: string;
}

export function createAiupExtension(options: AiupExtensionOptions = {}) {
	const aiupRoot = options.aiupRoot ?? AIUP_ROOT;

	return function aiupExtension(pi: ExtensionAPI): void {
		const g = globalThis as Record<symbol, unknown>;
		if (g[LOADED]) return;
		g[LOADED] = true;

		const plugins = loadPlugins(aiupRoot);
		const core = plugins.find((p) => p.id === CORE_PLUGIN);
		if (!core) throw new Error(`pi-aiup: ${CORE_PLUGIN} not found in ${aiupRoot}. Run "npm run sync".`);
		const layers = plugins.filter((p) => p.id !== CORE_PLUGIN);

		function activeLayers(cwd: string): { active: AiupPlugin[]; unknown: string[]; error?: string } {
			const { config, error } = loadConfig(cwd, CONFIG_DIR_NAME);
			const ids = config.layers.map(normalizeLayerId);
			return {
				active: layers.filter((l) => ids.includes(l.id)),
				unknown: config.layers.filter((_, i) => !layers.some((l) => l.id === ids[i])),
				error,
			};
		}

		// Layer skills load only when the project selects them, to keep the skill list in the prompt short.
		pi.on("resources_discover", (event) => {
			const { active } = activeLayers(event.cwd);
			return { skillPaths: active.flatMap((l) => l.skills.map((s) => join(l.skillsDir, s, "SKILL.md"))) };
		});

		pi.on("session_start", (_event, ctx) => {
			ctx.ui.setStatus("aiup", formatStatus(readProjectState(ctx.cwd)));
			const { unknown, error } = activeLayers(ctx.cwd);
			if (error) ctx.ui.notify(`pi-aiup: cannot read config: ${error}`, "warning");
			if (unknown.length > 0) ctx.ui.notify(`pi-aiup: unknown layer plugins in config: ${unknown.join(", ")}`, "warning");
		});

		pi.on("agent_settled", (_event, ctx) => {
			ctx.ui.setStatus("aiup", formatStatus(readProjectState(ctx.cwd)));
		});

		pi.on("before_agent_start", (event, ctx) => {
			const section = buildAiupPrompt({
				aiupRoot,
				core,
				activeLayers: activeLayers(ctx.cwd).active,
				availableLayers: layers,
				state: readProjectState(ctx.cwd),
				platform: process.platform,
			});
			return { systemPrompt: `${event.systemPrompt}\n\n${section}` };
		});

		// `/requirements`, `/use-case-spec UC-001`, ... as in Claude Code: aliases of `/skill:<name>`.
		for (const skill of core.skills) {
			pi.registerCommand(skill, {
				description: `AIUP: run the ${skill} skill`,
				handler: async (args, ctx) => {
					const text = `/skill:${skill}${args.trim() ? ` ${args.trim()}` : ""}`;
					pi.sendUserMessage(text, { expandPromptTemplates: true, ...(ctx.isIdle() ? {} : { deliverAs: "followUp" }) });
				},
			});
		}

		pi.registerCommand("aiup", {
			description: "AIUP: show the project state, the installed plugins, and the commands",
			handler: async (_args, ctx) => {
				const state = readProjectState(ctx.cwd);
				const lock = readUpstreamLock(aiupRoot);
				const { active } = activeLayers(ctx.cwd);
				ctx.ui.notify(
					[
						"AI Unified Process for pi",
						formatSummary(state),
						`- aiup-core ${core.version ?? "?"} from ${lock?.commit.slice(0, 7) ?? "unknown commit"}`,
						`- Active layers: ${active.map((l) => l.name).join(", ") || "none"} (change with /aiup-layers)`,
						`- Commands: ${core.skills.map((s) => `/${s}`).join(" ")}`,
						"- Not sure what to do next? Run /next",
					].join("\n"),
					"info",
				);
			},
		});

		pi.registerCommand("aiup-layers", {
			description: "AIUP: show or select the layer plugins of this project, e.g. /aiup-layers flyway jooq spring-boot vaadin",
			getArgumentCompletions: (prefix) => {
				const last = prefix.split(/\s+/).pop() ?? "";
				return layers
					.filter((l) => l.name.startsWith(last))
					.map((l) => ({ value: prefix.slice(0, prefix.length - last.length) + l.name, label: l.name, description: l.description }));
			},
			handler: async (args, ctx) => {
				const names = args.split(/[\s,]+/).filter(Boolean);
				if (names.length === 0) {
					const { active } = activeLayers(ctx.cwd);
					ctx.ui.notify(
						[
							`Active layer plugins: ${active.map((l) => l.name).join(", ") || "none"}`,
							"Available:",
							...layers.map((l) => `  ${l.name.padEnd(14)} ${l.skills.join(", ")}`),
							"Select: /aiup-layers <name...>   Clear: /aiup-layers none",
						].join("\n"),
						"info",
					);
					return;
				}
				const clear = names.length === 1 && names[0] === "none";
				const unknown = clear ? [] : names.filter((n) => !layers.some((l) => l.id === normalizeLayerId(n)));
				if (unknown.length > 0) {
					ctx.ui.notify(`Unknown layer plugins: ${unknown.join(", ")}. Run /aiup-layers to list them.`, "error");
					return;
				}
				const selected = clear ? [] : [...new Set(names.map((n) => normalizeLayerId(n).replace(/^aiup-/, "")))];
				const path = saveConfig(ctx.cwd, CONFIG_DIR_NAME, { layers: selected });
				ctx.ui.notify(`Saved ${path}. Reloading skills...`, "info");
				await ctx.reload();
			},
		});

		pi.registerCommand("aiup-mcp", {
			description: "AIUP: show the pi mcp commands for the documentation servers of the active layer plugins",
			handler: async (_args, ctx) => {
				const servers = new Map<string, string>();
				for (const layer of activeLayers(ctx.cwd).active) {
					for (const [name, s] of Object.entries(layer.mcpServers)) {
						if (s.url) servers.set(name, `pi mcp add ${name} --url ${s.url}`);
						else if (s.command) servers.set(name, `pi mcp add ${name} -- ${[s.command, ...(s.args ?? [])].join(" ")}`);
					}
				}
				ctx.ui.notify(
					servers.size === 0
						? "The active layer plugins declare no MCP servers. Select layers with /aiup-layers first."
						: ["The active layer plugins use these optional MCP servers. Add the ones you want, then /reload:", ...servers.values()].join(
								"\n",
							),
					"info",
				);
			},
		});
	};
}

export default createAiupExtension();
