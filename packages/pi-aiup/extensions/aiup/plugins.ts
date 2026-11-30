import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Root of the vendored AI Unified Process plugins (packages/pi-aiup/aiup). */
export const AIUP_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "aiup");

export const CORE_PLUGIN = "aiup-core";

export interface McpServerDefinition {
	type?: "stdio" | "http" | "streamable-http";
	url?: string;
	command?: string;
	args?: string[];
	env?: Record<string, string>;
}

export interface AiupPlugin {
	/** Upstream folder name, such as `aiup-spring-boot`. */
	id: string;
	/** Short name without the `aiup-` prefix, such as `spring-boot`. */
	name: string;
	version: string | undefined;
	description: string | undefined;
	dir: string;
	skillsDir: string;
	skills: string[];
	mcpServers: Record<string, McpServerDefinition>;
}

function readJson<T>(path: string): T | undefined {
	if (!existsSync(path)) return undefined;
	return JSON.parse(readFileSync(path, "utf8")) as T;
}

export function loadPlugin(root: string, id: string): AiupPlugin | undefined {
	const dir = join(root, id);
	const skillsDir = join(dir, "skills");
	if (!existsSync(skillsDir)) return undefined;
	const manifest = readJson<{ version?: string; description?: string }>(join(dir, "plugin.json"));
	const mcp = readJson<{ mcpServers?: Record<string, McpServerDefinition> }>(join(dir, "mcp.json"));
	const skills = readdirSync(skillsDir, { withFileTypes: true })
		.filter((e) => e.isDirectory() && existsSync(join(skillsDir, e.name, "SKILL.md")))
		.map((e) => e.name)
		.sort();
	return {
		id,
		name: id.replace(/^aiup-/, ""),
		version: manifest?.version,
		description: manifest?.description,
		dir,
		skillsDir,
		skills,
		mcpServers: mcp?.mcpServers ?? {},
	};
}

/** All vendored plugins, core first, then the layer plugins in alphabetical order. */
export function loadPlugins(root: string = AIUP_ROOT): AiupPlugin[] {
	if (!existsSync(root)) return [];
	const ids = readdirSync(root, { withFileTypes: true })
		.filter((e) => e.isDirectory() && e.name.startsWith("aiup-"))
		.map((e) => e.name)
		.sort((a, b) => (a === CORE_PLUGIN ? -1 : b === CORE_PLUGIN ? 1 : a.localeCompare(b)));
	return ids.map((id) => loadPlugin(root, id)).filter((p): p is AiupPlugin => p !== undefined);
}

/** Accepts `spring-boot`, `aiup-spring-boot`, or any casing of either. */
export function normalizeLayerId(name: string): string {
	const n = name.trim().toLowerCase();
	return n.startsWith("aiup-") ? n : `aiup-${n}`;
}

export interface UpstreamLock {
	repository: string;
	commit: string;
	plugins: Record<string, string | null>;
}

export function readUpstreamLock(root: string = AIUP_ROOT): UpstreamLock | undefined {
	return readJson<UpstreamLock>(join(root, "upstream.lock.json"));
}
