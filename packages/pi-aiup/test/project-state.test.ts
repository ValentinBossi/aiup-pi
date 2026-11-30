import { describe, expect, it } from "vitest";
import { formatStatus, readProjectState, readStatus } from "../extensions/aiup/project-state.ts";
import { makeProject, useCase } from "./helpers.ts";

const ELABORATED = {
	"docs/vision.md": "# Vision",
	"docs/requirements.md": "# Requirements",
	"docs/entity_model.md": "# Entities",
	"docs/use_cases.puml": "@startuml\n@enduml",
};

describe("readStatus", () => {
	it("reads the first status line", () => {
		expect(readStatus("# UC\n\n**Status:** Approved  \n")).toBe("Approved");
	});
	it("returns undefined without a status line", () => {
		expect(readStatus("# UC")).toBeUndefined();
	});
});

describe("readProjectState", () => {
	it("reports no phase without docs/", () => {
		const state = readProjectState(makeProject());
		expect(state.phase).toBe("None");
		expect(formatStatus(state)).toBe("AIUP · no docs/ yet");
	});

	it("is in Inception while requirements are missing", () => {
		expect(readProjectState(makeProject({ "docs/vision.md": "# Vision" })).phase).toBe("Inception");
	});

	it("is in Elaboration until entity model, diagram, and use cases exist", () => {
		const { "docs/use_cases.puml": _, ...withoutDiagram } = ELABORATED;
		expect(readProjectState(makeProject(withoutDiagram)).phase).toBe("Elaboration");
		expect(readProjectState(makeProject(ELABORATED)).phase).toBe("Elaboration");
	});

	it("counts use cases per status and open questions in Construction", () => {
		const state = readProjectState(
			makeProject({
				...ELABORATED,
				"docs/use_cases/UC-001-a.md": useCase("UC-001", "Done"),
				"docs/use_cases/UC-002-b.md": useCase("UC-002", "Approved"),
				"docs/use_cases/UC-003-c.md": useCase("UC-003", "Obsolete"),
				"docs/use_cases/README.md": "not a use case",
				"docs/test_cases/TC-001-x.md": "# TC",
				"docs/open_questions.md": "## OQ-001\n**Status:** Open\n\n## OQ-002\n**Status:** Answered\n",
			}),
		);
		expect(state.phase).toBe("Construction");
		expect(state.useCases).toEqual({ total: 3, byStatus: { Done: 1, Approved: 1, Obsolete: 1 } });
		expect(state.testCases).toBe(1);
		expect(state.openQuestions).toBe(1);
		expect(formatStatus(state)).toBe("AIUP · Construction · UC 1/2 Done · 1 OQ open");
	});

	it("is in Transition when every active use case is Done", () => {
		const state = readProjectState(
			makeProject({
				...ELABORATED,
				"docs/use_cases/UC-001-a.md": useCase("UC-001", "Done"),
				"docs/use_cases/UC-002-b.md": useCase("UC-002", "Obsolete"),
			}),
		);
		expect(state.phase).toBe("Transition");
	});
});
