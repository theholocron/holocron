import { describe, expect, it } from "vitest";

import { PREVIEW_LABEL_COLOR, previewLabelDefs } from "./preview-label-defs.js";

describe("previewLabelDefs", () => {
	it("makes one label for the label input of a deploy-preview task", () => {
		expect(
			previewLabelDefs([{ name: "deploy-preview", with: { label: "deploy-preview-api", app: "api" } }])
		).toEqual([
			{
				name: "deploy-preview-api",
				color: PREVIEW_LABEL_COLOR,
				description: "Deploys a preview of the pull request: api",
			},
		]);
	});

	it("makes a label shared by several tasks once, naming each app", () => {
		const labels = previewLabelDefs([
			{ name: "deploy-preview", with: { label: "deploy-preview", app: "web" } },
			{ name: "deploy-preview", with: { label: "deploy-preview", app: "admin" } },
			{ name: "deploy-preview", with: { label: "deploy-preview", app: "web" } },
		]);
		expect(labels).toHaveLength(1);
		expect(labels[0]!.description).toBe("Deploys a preview of the pull request: web, admin");
	});

	it("describes a label whose tasks name no app", () => {
		const [label] = previewLabelDefs([{ name: "deploy-preview", with: { label: "preview" } }]);
		expect(label!.description).toBe("Deploys a preview of the pull request");
	});

	it("cuts a description to GitHub's 100 characters", () => {
		const tasks = Array.from({ length: 30 }, (_, i) => ({
			name: "deploy-preview",
			with: { label: "preview", app: `application-${i}` },
		}));
		const [label] = previewLabelDefs(tasks);
		expect(label!.description).toHaveLength(100);
		expect(label!.description.endsWith("…")).toBe(true);
	});

	it("ignores other tasks, a task with no label, an empty label and a bare task name", () => {
		expect(
			previewLabelDefs([
				"deploy-preview",
				"typecheck",
				{ name: "build", with: { label: "not-a-preview" } },
				{ name: "deploy-preview", with: { app: "web" } },
				{ name: "deploy-preview", with: { label: "  " } },
				{ name: "deploy-preview", with: { label: 7 } },
				{ name: "deploy-preview" },
			])
		).toEqual([]);
	});

	it("makes none with no tasks", () => {
		expect(previewLabelDefs(undefined)).toEqual([]);
		expect(previewLabelDefs([])).toEqual([]);
	});
});
