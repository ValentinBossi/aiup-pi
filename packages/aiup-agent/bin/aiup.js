#!/usr/bin/env node
import { run } from "../src/launcher.js";

run(process.argv.slice(2)).then(
	(code) => process.exit(code),
	(error) => {
		console.error(`aiup: ${error instanceof Error ? error.message : String(error)}`);
		process.exit(1);
	},
);
