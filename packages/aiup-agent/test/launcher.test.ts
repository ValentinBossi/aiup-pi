import { describe, expect, it } from "vitest";
import { buildPiArgs, findPackage } from "../src/launcher.js";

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
