// @ts-check
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { constants } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** pi subcommands that manage pi itself; they run without the AIUP extension. */
export const PI_SUBCOMMANDS = new Set(["install", "remove", "uninstall", "update", "list", "config", "auth", "mcp"]);

export const SELF_UPDATE_COMMAND = "npm install -g @bss/aiup-agent@latest";

/**
 * Finds an installed package the way Node resolves bare specifiers: in the node_modules folders from this
 * file upwards. Reading package.json directly avoids the packages' `exports` maps.
 * @param {string} name
 * @param {string} [from]
 * @returns {{ dir: string, pkg: Record<string, any> }}
 */
export function findPackage(name, from = dirname(fileURLToPath(import.meta.url))) {
	for (let dir = from; ; dir = dirname(dir)) {
		const candidate = join(dir, "node_modules", ...name.split("/"));
		if (existsSync(join(candidate, "package.json"))) {
			return { dir: candidate, pkg: JSON.parse(readFileSync(join(candidate, "package.json"), "utf8")) };
		}
		if (dirname(dir) === dir) throw new Error(`Cannot find the installed package ${name}`);
	}
}

/**
 * The arguments for pi: the AIUP package as an extra extension, except for pi's management subcommands.
 * @param {string[]} args
 * @param {string} aiupDir
 * @returns {string[]}
 */
export function buildPiArgs(args, aiupDir) {
	const [first] = args;
	if (first !== undefined && PI_SUBCOMMANDS.has(first)) return args;
	return ["-e", aiupDir, ...args];
}

/**
 * @param {string[]} args
 * @returns {Promise<number>}
 */
export async function run(args) {
	const pi = findPackage("@earendil-works/pi-coding-agent");
	const aiup = findPackage("@bss/pi-aiup");
	const self = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8"));

	if (args.length === 1 && (args[0] === "--version" || args[0] === "-v")) {
		console.log(`aiup-agent ${self.version} (pi-aiup ${aiup.pkg.version}, pi ${pi.pkg.version})`);
		return 0;
	}

	const piBin = typeof pi.pkg.bin === "string" ? pi.pkg.bin : pi.pkg.bin?.pi;
	if (!piBin) throw new Error("The installed pi package declares no pi binary.");

	const env = { ...process.env };
	// `aiup update` should update this distribution, not a separate global pi.
	env.PI_SELF_UPDATE_COMMAND ??= SELF_UPDATE_COMMAND;
	env.AIUP_AGENT_VERSION = self.version;

	const child = spawn(process.execPath, [join(pi.dir, piBin), ...buildPiArgs(args, aiup.dir)], { stdio: "inherit", env });
	for (const signal of /** @type {const} */ (["SIGINT", "SIGTERM", "SIGHUP"])) {
		// pi handles Ctrl+C itself; the parent must only stay alive and forward termination.
		process.on(signal, () => {
			if (signal !== "SIGINT") child.kill(signal);
		});
	}
	return new Promise((resolve, reject) => {
		child.on("error", reject);
		child.on("exit", (code, signal) => resolve(code ?? 128 + (signal ? (constants.signals[signal] ?? 0) : 0)));
	});
}
