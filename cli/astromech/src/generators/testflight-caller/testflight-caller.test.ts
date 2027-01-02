import { describe, expect, it } from "vitest";

import { createAstromech } from "../../astromech.js";
import type { TaskEntry } from "../../config/schema/index.js";
import { testflightCaller } from "./testflight-caller.js";
import type { TestflightApp } from "./testflight-caller.type.js";

const app: TestflightApp = {
	name: "ios",
	kind: "apple",
	apple: {
		bundleId: "com.example.Pilot",
		platform: "ios",
		testflightGroup: "Core Team",
		developerTeamId: "ABCD123456",
	},
};

const task: TaskEntry = {
	name: "deploy-testflight",
	inline: true,
	local: false,
	with: {
		app: "ios",
		ref: "beta/internal",
		environment: "internal-testflight",
		runner: "macos-26",
		"xcode-version": "26.2",
		"node-version": "22.22.0",
	},
};

const tasks = (entries: TaskEntry[], apps: readonly TestflightApp[] = [app]) =>
	createAstromech({ cwd: "/repo", config: { tasks: entries }, nativeApps: apps }).thinCallers();

describe("protected native TestFlight caller", () => {
	it("is generated only on explicit opt-in and is deterministic", () => {
		expect(tasks([]).size).toBe(0);
		expect(tasks([{ ...task, ci: false }]).size).toBe(0);
		expect(tasks([task])).toEqual(tasks([task]));
	});

	it("fills exact branch, app, team, platform, environment and toolchain, with no reusable call", () => {
		const workflow = tasks([task]).get("deploy-testflight.yml")!;
		expect(workflow).toContain('branches: ["beta/internal"]');
		expect(workflow).toContain("workflow_dispatch: {}");
		expect(workflow).not.toMatch(/pull_request|workflow_call|workflow_run|inputs\./);
		expect(workflow).not.toContain("uses: theholocron/");
		expect(workflow).toContain("permissions:\n  contents: read");
		expect(workflow).toContain("group: testflight-com.example.pilot");
		expect(workflow).toContain("cancel-in-progress: false");
		expect(workflow.match(/environment: "internal-testflight"/g)).toHaveLength(2);
		expect(workflow.match(/TRUSTED_REF: "beta\/internal"/g)).toHaveLength(3);
		expect(workflow).toContain('BUNDLE_ID: "com.example.Pilot"');
		expect(workflow).toContain('APP_PLATFORM: "ios"');
		expect(workflow).toContain('TESTFLIGHT_GROUP: "Core Team"');
		expect(workflow).toContain('DEVELOPER_TEAM_ID: "ABCD123456"');
		expect(workflow).toContain('APP_NAME: "ios"');
		expect(workflow).toContain('XCODE_VERSION: "26.2"');
		expect(workflow).toContain('runs-on: "macos-26"');
		expect(workflow.match(/node-version: "22\.22\.0"/g)).toHaveLength(2);
		expect(workflow).not.toContain("__HOLOCRON_TESTFLIGHT");
	});

	it("does not change a bundle's concurrency group when a caller, branch or Environment is renamed", () => {
		const custom = { ...task, id: "ios-pilot", with: { ...task.with, ref: "other/release", environment: "other" } };
		const workflow = tasks([custom]).get("ios-pilot.yml")!;
		expect(workflow).toMatch(/^name: ios-pilot$/m);
		expect(workflow).toContain("group: testflight-com.example.pilot");
		expect(workflow).toContain('environment: "other"');
		expect(workflow).toContain('branches: ["other/release"]');
	});

	it("refuses duplicate callers and two delivery tasks for the same bundle", () => {
		expect(() => tasks([task, task])).toThrow(/two entries write/);
		expect(() => tasks([task, { ...task, id: "other" }])).toThrow(/at most one/);
	});

	it("refuses protected delivery disguised as a required or Sentinel check, and additional path filters", () => {
		for (const entry of [
			{ ...task, inline: false },
			{ ...task, required: true },
			{ ...task, sentinel: true },
			{ ...task, paths: ["apps/**"] },
		]) {
			expect(() => tasks([entry])).toThrow(/deploy-testflight/);
		}
		expect(() => testflightCaller({ ...task, sentinel: true }, [app])).toThrow(/Sentinel/);
		expect(() => tasks([{ ...task, with: { ...task.with, bundleId: "other" } }])).toThrow(/unknown setting/);
	});

	it("requires every setting and rejects nonliteral workflow inputs", () => {
		for (const key of Object.keys(task.with!)) {
			const withSetting = { ...task.with };
			delete withSetting[key];
			expect(() => tasks([{ ...task, with: withSetting }])).toThrow(key);
		}
		expect(() => testflightCaller({ name: task.name, inline: true }, [app])).toThrow(/app/);
		for (const ref of [
			"",
			"main\n",
			"refs/heads/main",
			"main*",
			"main; ls",
			"a..b",
			"a//b",
			"a/.b",
			"a.lock",
			"a.",
			"a/",
			"${{ inputs.ref }}",
		]) {
			expect(() => tasks([{ ...task, with: { ...task.with, ref } }])).toThrow(/ref/);
		}
		for (const [key, value] of [
			["runner", "macos-latest"],
			["runner", "macos-99"],
			["xcode-version", "latest"],
			["node-version", "22"],
			["node-version", "20.0.0"],
			["environment", "testflight: unsafe"],
			["app", "-option"],
			["app", 123],
		] as const) {
			expect(() => tasks([{ ...task, with: { ...task.with, [key]: value } }])).toThrow(key);
		}
	});

	it("requires exactly one standalone Apple app with configured bundle, group and team", () => {
		expect(() => tasks([task], [])).toThrow(/exactly one root Apple app/);
		expect(() => tasks([task], [app, app])).toThrow(/exactly one root Apple app/);
		expect(() => tasks([task], [{ name: "ios", kind: "web" }])).toThrow(/Apple app/);
		expect(() => tasks([task], [{ name: "ios", kind: "apple" }])).toThrow(/Apple app/);
		for (const [key, value] of [
			["bundleId", undefined],
			["bundleId", "${{ vars.BUNDLE }}"],
			["platform", "watchos"],
			["testflightGroup", ""],
			["testflightGroup", "Core Team\n"],
			["developerTeamId", "issuer-uuid"],
		] as const) {
			expect(() => tasks([task], [{ ...app, apple: { ...app.apple, [key]: value } }])).toThrow(
				key === "platform" ? /platform/ : key
			);
		}
	});

	it("refuses to generate without the root apps context", () => {
		expect(() => createAstromech({ cwd: "/repo", config: { tasks: [task] } }).thinCallers()).toThrow(/Apple app/);
	});
});
