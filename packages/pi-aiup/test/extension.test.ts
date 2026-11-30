import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createAiupExtension } from "../extensions/aiup/index.ts";
import { AIUP_ROOT } from "../extensions/aiup/plugins.ts";
import { makeProject } from "./helpers.ts";

type Handler = (event: Record<string, unknown>, ctx: unknown) => unknown;
type Command = { description?: string; handler: (args: string, ctx: unknown) => Promise<void> };

/** A minimal stand-in for pi's ExtensionAPI that records what the extension registers. */
function fakePi() {
	const handlers = new Map<string, Handler>();
	const commands = new Map<string, Command>();
	const sent: Array<{ text: string; options: unknown }> = [];
	const api = {
		on: (event: string, handler: Handler) => {
			handlers.set(event, handler);
			return () => handlers.delete(event);
		},
		registerCommand: (name: string, command: Command) => commands.set(name, command),
		sendUserMessage: (text: string, options: unknown) => sent.push({ text, options }),
	};
	return { api, handlers, commands, sent };
}

function fakeCtx(cwd: string, idle = true) {
	return {
		cwd,
		isIdle: () => idle,
		reload: vi.fn(async () => {}),
		ui: { notify: vi.fn(), setStatus: vi.fn() },
	};
}

function load() {
	const pi = fakePi();
	// biome-ignore lint/suspicious/noExplicitAny: the fake implements only what the extension uses
	createAiupExtension({ aiupRoot: AIUP_ROOT })(pi.api as any);
	return pi;
}

describe("aiup extension", () => {
	beforeEach(() => {
		delete (globalThis as Record<symbol, unknown>)[Symbol.for("@bss/pi-aiup.loaded")];
	});

	it("registers one command per core skill plus the aiup commands", () => {
		const { commands } = load();
		expect([...commands.keys()]).toEqual(
			expect.arrayContaining(["requirements", "use-case-spec", "next", "aiup", "aiup-layers", "aiup-mcp"]),
		);
	});

	it("loads only once per process", () => {
		load();
		const second = load();
		expect(second.commands.size).toBe(0);
	});

	it("forwards a skill command with its arguments as /skill:<name>", async () => {
		const { commands, sent } = load();
		await commands.get("use-case-spec")?.handler(" UC-001 ", fakeCtx(makeProject(), false));
		expect(sent).toEqual([{ text: "/skill:use-case-spec UC-001", options: { expandPromptTemplates: true, deliverAs: "followUp" } }]);
	});

	it("adds layer skills only for the layers the project selects", async () => {
		const { handlers } = load();
		const discover = handlers.get("resources_discover");
		expect(await discover?.({ cwd: makeProject(), reason: "startup" }, {})).toEqual({ skillPaths: [] });

		const cwd = makeProject({ ".pi/aiup.json": JSON.stringify({ layers: ["flyway"] }) });
		const result = (await discover?.({ cwd, reason: "startup" }, {})) as { skillPaths: string[] };
		expect(result.skillPaths).toEqual([join(AIUP_ROOT, "aiup-flyway", "skills", "flyway-schema", "SKILL.md")]);
	});

	it("saves the layer selection and reloads", async () => {
		const { commands } = load();
		const cwd = makeProject();
		const ctx = fakeCtx(cwd);
		await commands.get("aiup-layers")?.handler("aiup-jooq spring-boot jooq", ctx);
		expect(ctx.reload).toHaveBeenCalledOnce();
		expect(JSON.parse(readFileSync(join(cwd, ".pi", "aiup.json"), "utf8"))).toEqual({ layers: ["jooq", "spring-boot"] });
	});

	it("rejects unknown layers without saving", async () => {
		const { commands } = load();
		const ctx = fakeCtx(makeProject());
		await commands.get("aiup-layers")?.handler("cobol", ctx);
		expect(ctx.ui.notify).toHaveBeenCalledWith(expect.stringContaining("Unknown layer plugins: cobol"), "error");
		expect(ctx.reload).not.toHaveBeenCalled();
	});

	it("appends the AIUP section to the system prompt", async () => {
		const { handlers } = load();
		const result = (await handlers.get("before_agent_start")?.({ systemPrompt: "BASE" }, fakeCtx(makeProject()))) as {
			systemPrompt: string;
		};
		expect(result.systemPrompt.startsWith("BASE\n\n<aiup>")).toBe(true);
		expect(result.systemPrompt).toContain(join(AIUP_ROOT, "aiup-core", "agents", "uc-coverage-layered.md"));
		expect(result.systemPrompt).toContain("Heuristic phase: None");
	});
});
