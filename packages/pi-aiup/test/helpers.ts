import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

/** Creates a temporary project with the given files (path relative to the project root -> content). */
export function makeProject(files: Record<string, string> = {}): string {
	const dir = mkdtempSync(join(tmpdir(), "pi-aiup-test-"));
	for (const [path, content] of Object.entries(files)) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), content);
	}
	return dir;
}

export function useCase(id: string, status: string): string {
	return `# ${id}: Something\n\n**Status:** ${status}\n**Requirements:** FR-001\n`;
}
