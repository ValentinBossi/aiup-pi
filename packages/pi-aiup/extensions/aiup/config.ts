import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * Project configuration of pi-aiup, stored in `<project>/<config dir>/aiup.json` (`.pi/aiup.json`).
 *
 * It only selects which of the bundled AIUP layer plugins load, so it is safe to read before project
 * trust: it can never point pi at code or skills outside this package.
 */
export interface AiupConfig {
	/** Layer plugins whose skills load, such as `["flyway", "jooq", "spring-boot", "vaadin"]`. */
	layers: string[];
}

export const CONFIG_FILE = "aiup.json";

export const DEFAULT_CONFIG: AiupConfig = { layers: [] };

export function configPath(cwd: string, configDirName: string): string {
	return join(cwd, configDirName, CONFIG_FILE);
}

export function parseConfig(raw: unknown): AiupConfig {
	if (typeof raw !== "object" || raw === null) return { ...DEFAULT_CONFIG };
	const layers = (raw as { layers?: unknown }).layers;
	return {
		layers: Array.isArray(layers) ? layers.filter((l): l is string => typeof l === "string" && l.trim() !== "") : [],
	};
}

export function loadConfig(cwd: string, configDirName: string): { config: AiupConfig; error?: string } {
	const path = configPath(cwd, configDirName);
	if (!existsSync(path)) return { config: { ...DEFAULT_CONFIG } };
	try {
		return { config: parseConfig(JSON.parse(readFileSync(path, "utf8"))) };
	} catch (e) {
		return { config: { ...DEFAULT_CONFIG }, error: `${path}: ${(e as Error).message}` };
	}
}

export function saveConfig(cwd: string, configDirName: string, config: AiupConfig): string {
	const path = configPath(cwd, configDirName);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`);
	return path;
}
