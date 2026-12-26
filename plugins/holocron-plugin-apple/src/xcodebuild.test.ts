import { describe, expect, it } from "vitest";

import type { AppleApp } from "./apple-app.js";
import { derivedDataPath, xcodebuildArgs } from "./xcodebuild.js";

const app: AppleApp = {
	name: "ios",
	dir: "/repo/apps/ios",
	repoRoot: "/repo",
	platform: "ios",
	container: { kind: "project", path: "Example.xcodeproj" },
	scheme: "Example",
	bundleId: "com.example.app",
	requires: [],
};

describe("derivedDataPath", () => {
	it("is a folder of its own for each repository and app under the cache", () => {
		const path = derivedDataPath("/cache", app);
		expect(path).toMatch(/^\/cache\/holocron\/apple\/[0-9a-f]{12}-ios\/DerivedData$/);
		expect(derivedDataPath("/cache", { ...app, name: "macos" })).not.toBe(path);
	});

	it("differs between two checkouts of the same repository", () => {
		expect(derivedDataPath("/cache", { ...app, repoRoot: "/other/repo" })).not.toBe(derivedDataPath("/cache", app));
	});

	it("is the same on every call", () => {
		expect(derivedDataPath("/cache", app)).toBe(derivedDataPath("/cache", app));
	});
});

describe("xcodebuildArgs", () => {
	it("builds a project unsigned into the derived data folder", () => {
		expect(xcodebuildArgs(app, "build", "generic/platform=iOS Simulator", "/cache/dd")).toEqual([
			"build",
			"-project",
			"Example.xcodeproj",
			"-scheme",
			"Example",
			"-destination",
			"generic/platform=iOS Simulator",
			"-derivedDataPath",
			"/cache/dd",
			"CODE_SIGNING_ALLOWED=NO",
		]);
	});

	it("uses -workspace for a workspace and the test action for a test", () => {
		const args = xcodebuildArgs(
			{ ...app, container: { kind: "workspace", path: "My App.xcworkspace" } },
			"test",
			"platform=macOS",
			"/cache/dd"
		);
		expect(args.slice(0, 3)).toEqual(["test", "-workspace", "My App.xcworkspace"]);
	});
});
