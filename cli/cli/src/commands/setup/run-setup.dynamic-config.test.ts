import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { circleciLoaded, circleciLoader } from "../read-dynamic-config/read-dynamic-config.testing.js";
import { runSetup } from "./run-setup.js";

let root: string;
beforeEach(async () => {
	root = await mkdtemp(join(tmpdir(), "setup-dynamic-"));
});
afterEach(() => rm(root, { recursive: true, force: true }));

async function setup(mode: "side-by-side" | "fallback") {
	const loaded = { ...circleciLoaded(mode), filepath: join(root, "holocron.config.json") };
	const enableDynamicConfig = vi.fn(async () => {});
	const { loader, createPlugin } = circleciLoader(
		loaded,
		{ getDynamicConfig: async () => false, enableDynamicConfig },
		{ cliToken: "a-github-token", cliTokens: { circleci: "own" } }
	);
	const lines: string[] = [];
	const report = await runSetup({
		loaded,
		context: { repoRoot: root, cliToken: "a-github-token", cliTokens: { circleci: "own" } },
		loader,
		print: (line) => void lines.push(line),
	});
	const rows = report.steps.filter((step) => step.capability === "ci");
	return { rows, lines, enableDynamicConfig, createPlugin };
}

describe("runSetup CircleCI dynamic configuration", () => {
	it("turns it on under a circleci section, with the CircleCI token only", async () => {
		const { rows, lines, enableDynamicConfig, createPlugin } = await setup("side-by-side");
		expect(rows.map((row) => [row.status, row.message])).toEqual([["ok", "turned on"]]);
		expect(enableDynamicConfig).toHaveBeenCalledOnce();
		expect(createPlugin.mock.calls[0]![0].cliToken).toBe("own");
		expect(lines.some((line) => line.includes("circleci"))).toBe(true);
	});

	it("has no section and loads nothing for a static config", async () => {
		const { rows, enableDynamicConfig, createPlugin } = await setup("fallback");
		expect(rows).toEqual([]);
		expect(enableDynamicConfig).not.toHaveBeenCalled();
		expect(createPlugin).not.toHaveBeenCalled();
	});
});
