import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig, parseConfig, saveConfig } from "../extensions/aiup/config.ts";
import { AIUP_ROOT, CORE_PLUGIN, loadPlugins, normalizeLayerId, readUpstreamLock } from "../extensions/aiup/plugins.ts";
import { makeProject } from "./helpers.ts";

describe("vendored plugins", () => {
	const plugins = loadPlugins();

	it("loads aiup-core first with its skills and the coverage agent", () => {
		const core = plugins[0];
		expect(core?.id).toBe(CORE_PLUGIN);
		expect(core?.skills).toEqual(expect.arrayContaining(["requirements", "use-case-spec", "next", "spec-review"]));
		expect(existsSync(join(core?.dir ?? "", "agents", "uc-coverage-layered.md"))).toBe(true);
	});

	it("loads the layer plugins with their MCP servers", () => {
		const springBoot = plugins.find((p) => p.id === "aiup-spring-boot");
		expect(springBoot?.name).toBe("spring-boot");
		expect(springBoot?.skills).toContain("spring-service");
		expect(plugins.find((p) => p.id === "aiup-flyway")?.mcpServers).toHaveProperty("context7");
	});

	it("has no skill name twice across all plugins", () => {
		const names = plugins.flatMap((p) => p.skills);
		expect(new Set(names).size).toBe(names.length);
	});

	it("records the upstream commit", () => {
		expect(readUpstreamLock()?.commit).toMatch(/^[0-9a-f]{40}$/);
		expect(existsSync(join(AIUP_ROOT, "NOTICE"))).toBe(true);
	});
});

describe("normalizeLayerId", () => {
	it.each([
		["spring-boot", "aiup-spring-boot"],
		["aiup-jooq", "aiup-jooq"],
		[" Vaadin ", "aiup-vaadin"],
	])("%s -> %s", (input, expected) => {
		expect(normalizeLayerId(input)).toBe(expected);
	});
});

describe("config", () => {
	it("defaults to no layers and ignores invalid entries", () => {
		expect(parseConfig(null)).toEqual({ layers: [] });
		expect(parseConfig({ layers: ["jooq", 3, ""] })).toEqual({ layers: ["jooq"] });
	});

	it("round-trips through the project config directory", () => {
		const cwd = makeProject();
		const path = saveConfig(cwd, ".pi", { layers: ["flyway", "jooq"] });
		expect(path).toBe(join(cwd, ".pi", "aiup.json"));
		expect(loadConfig(cwd, ".pi").config).toEqual({ layers: ["flyway", "jooq"] });
		expect(JSON.parse(readFileSync(path, "utf8"))).toEqual({ layers: ["flyway", "jooq"] });
	});

	it("reports a broken config file instead of throwing", () => {
		const cwd = makeProject({ ".pi/aiup.json": "{ not json" });
		const { config, error } = loadConfig(cwd, ".pi");
		expect(config).toEqual({ layers: [] });
		expect(error).toContain("aiup.json");
	});
});
