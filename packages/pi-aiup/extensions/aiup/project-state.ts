import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * A quick, read-only snapshot of an AI Unified Process project for the status line and the system
 * prompt. It is a heuristic on purpose: the authoritative next step comes from `/next`, which runs the
 * upstream spec lint.
 */
export type AiupPhase = "None" | "Inception" | "Elaboration" | "Construction" | "Transition";

export const USE_CASE_STATUSES = ["Draft", "Reviewed", "Approved", "Implemented", "Tested", "Done", "Obsolete"] as const;

export interface ProjectState {
	docsDir: string;
	hasDocs: boolean;
	hasVision: boolean;
	hasRequirements: boolean;
	hasEntityModel: boolean;
	hasUseCaseDiagram: boolean;
	hasStack: boolean;
	useCases: { total: number; byStatus: Record<string, number> };
	testCases: number;
	openQuestions: number;
	phase: AiupPhase;
}

const STATUS_LINE = /^\*\*Status:\*\*\s*([A-Za-z]+)/m;

function listMarkdown(dir: string, prefix: string): string[] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir).filter((f) => f.startsWith(prefix) && f.endsWith(".md"));
}

export function readStatus(markdown: string): string | undefined {
	return STATUS_LINE.exec(markdown)?.[1];
}

function countOpenQuestions(path: string): number {
	if (!existsSync(path)) return 0;
	return readFileSync(path, "utf8").match(/^\*\*Status:\*\*\s*Open\b/gm)?.length ?? 0;
}

export function derivePhase(s: Omit<ProjectState, "phase">): AiupPhase {
	if (!s.hasDocs) return "None";
	if (!s.hasRequirements) return "Inception";
	if (!s.hasEntityModel || !s.hasUseCaseDiagram || s.useCases.total === 0) return "Elaboration";
	const active = s.useCases.total - (s.useCases.byStatus.Obsolete ?? 0);
	if (active > 0 && (s.useCases.byStatus.Done ?? 0) === active) return "Transition";
	return "Construction";
}

export function readProjectState(cwd: string): ProjectState {
	const docsDir = join(cwd, "docs");
	const useCaseDir = join(docsDir, "use_cases");
	const byStatus: Record<string, number> = {};
	const useCaseFiles = listMarkdown(useCaseDir, "UC-");
	for (const file of useCaseFiles) {
		const status = readStatus(readFileSync(join(useCaseDir, file), "utf8")) ?? "Unknown";
		byStatus[status] = (byStatus[status] ?? 0) + 1;
	}
	const partial = {
		docsDir,
		hasDocs: existsSync(docsDir),
		hasVision: existsSync(join(docsDir, "vision.md")),
		hasRequirements: existsSync(join(docsDir, "requirements.md")),
		hasEntityModel: existsSync(join(docsDir, "entity_model.md")),
		hasUseCaseDiagram: existsSync(join(docsDir, "use_cases.puml")),
		hasStack: existsSync(join(docsDir, "architecture", "stack.md")),
		useCases: { total: useCaseFiles.length, byStatus },
		testCases: listMarkdown(join(docsDir, "test_cases"), "TC-").length,
		openQuestions: countOpenQuestions(join(docsDir, "open_questions.md")),
	};
	return { ...partial, phase: derivePhase(partial) };
}

/** One line for the footer, such as `AIUP · Construction · UC 2/5 Done · 1 OQ`. */
export function formatStatus(s: ProjectState): string {
	if (s.phase === "None") return "AIUP · no docs/ yet";
	const parts = ["AIUP", s.phase];
	if (s.useCases.total > 0) {
		const active = s.useCases.total - (s.useCases.byStatus.Obsolete ?? 0);
		parts.push(`UC ${s.useCases.byStatus.Done ?? 0}/${active} Done`);
	}
	if (s.openQuestions > 0) parts.push(`${s.openQuestions} OQ open`);
	return parts.join(" · ");
}

/** A compact Markdown summary for the system prompt. */
export function formatSummary(s: ProjectState): string {
	const yes = (b: boolean) => (b ? "present" : "missing");
	const statuses = USE_CASE_STATUSES.filter((st) => s.useCases.byStatus[st])
		.map((st) => `${st} ${s.useCases.byStatus[st]}`)
		.concat(s.useCases.byStatus.Unknown ? [`no status ${s.useCases.byStatus.Unknown}`] : [])
		.join(", ");
	return [
		`- Heuristic phase: ${s.phase}`,
		`- docs/vision.md: ${yes(s.hasVision)}; docs/requirements.md: ${yes(s.hasRequirements)}; docs/entity_model.md: ${yes(s.hasEntityModel)}; docs/use_cases.puml: ${yes(s.hasUseCaseDiagram)}; docs/architecture/stack.md: ${yes(s.hasStack)}`,
		`- Use case specifications: ${s.useCases.total}${statuses ? ` (${statuses})` : ""}; test cases: ${s.testCases}; open questions: ${s.openQuestions}`,
	].join("\n");
}
