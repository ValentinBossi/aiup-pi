import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { agentDir, buildEnv, buildPiArgs, ensureAgentDir, findPackage, SELF_UPDATE_COMMAND } from "../src/launcher.js";

describe("buildPiArgs", () => {
	it("adds the AIUP package as an extension for an interactive session", () => {
		expect(buildPiArgs([], "/aiup")).toEqual(["-e", "/aiup"]);
		expect(buildPiArgs(["-p", "what next?"], "/aiup")).toEqual(["-e", "/aiup", "-p", "what next?"]);
	});

	it.each(["install", "update", "mcp", "auth", "config", "list", "remove"])("passes the %s subcommand through unchanged", (cmd) => {
		expect(buildPiArgs([cmd, "x"], "/aiup")).toEqual([cmd, "x"]);
	});
});

describe("findPackage", () => {
	it("resolves pi and the AIUP package from the workspace", () => {
		expect(findPackage("@earendil-works/pi-coding-agent").pkg.name).toBe("@earendil-works/pi-coding-agent");
		expect(findPackage("@bss/pi-aiup").pkg.pi.skills).toEqual(["./aiup/aiup-core/skills"]);
	});
});

describe("separation from an installed pi", () => {
	it("uses its own agent directory and drops the user's pi overrides", () => {
		const env = buildEnv(
			{ PATH: "x", PI_CODING_AGENT_DIR: "/home/u/.pi/agent", PI_CODING_AGENT_SESSION_DIR: "/s", PI_SELF_UPDATE_COMMAND: "npm i -g pi" },
			"1.2.3",
			"/home/u",
		);
		expect(env.PI_CODING_AGENT_DIR).toBe(join("/home/u", ".aiup", "agent"));
		expect(env).not.toHaveProperty("PI_CODING_AGENT_SESSION_DIR");
		expect(env.PI_SELF_UPDATE_COMMAND).toBe(SELF_UPDATE_COMMAND);
		expect(env.PATH).toBe("x");
	});

	it("honors AIUP_AGENT_DIR", () => {
		expect(agentDir({ AIUP_AGENT_DIR: "/custom" }, "/home/u")).toBe("/custom");
	});

	it("creates the agent directory once, excluding the shared ~/.agents/skills", () => {
		const home = mkdtempSync(join(tmpdir(), "aiup-home-"));
		const dir = join(home, ".aiup", "agent");
		expect(ensureAgentDir(dir, home)).toBe(true);
		expect(existsSync(join(dir, "skills"))).toBe(true);
		const settings = JSON.parse(readFileSync(join(dir, "settings.json"), "utf8"));
		expect(settings).toEqual({ skills: [`!${join(home, ".agents", "skills").replaceAll("\\", "/")}/**`] });

		writeFileSync(join(dir, "settings.json"), "{}");
		expect(ensureAgentDir(dir, home)).toBe(false);
		expect(readFileSync(join(dir, "settings.json"), "utf8")).toBe("{}");
	});
});
