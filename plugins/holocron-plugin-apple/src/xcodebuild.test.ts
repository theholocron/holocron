import { describe, expect, it } from "vitest";

import type { AppleApp } from "./apple-app.js";
import { buildSettingsArgs, builtProductPath, derivedDataPath, signedBuildArgs, xcodebuildArgs } from "./xcodebuild.js";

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

describe("signedBuildArgs", () => {
	it("builds for a destination with automatic signing, and registers a device only when asked", () => {
		const args = signedBuildArgs(app, "id=abc", "/cache/dd", false);
		expect(args).toEqual([
			"build",
			"-project",
			"Example.xcodeproj",
			"-scheme",
			"Example",
			"-destination",
			"id=abc",
			"-derivedDataPath",
			"/cache/dd",
			"-allowProvisioningUpdates",
		]);
		expect(args).not.toContain("CODE_SIGNING_ALLOWED=NO");
		expect(signedBuildArgs(app, "id=abc", "/cache/dd", true)).toContain("-allowProvisioningDeviceRegistration");
	});
});

describe("buildSettingsArgs", () => {
	it("asks for the settings of the same build as JSON", () => {
		expect(buildSettingsArgs(app, "id=abc", "/cache/dd").slice(0, 3)).toEqual([
			"-showBuildSettings",
			"-json",
			"-project",
		]);
	});
});

describe("builtProductPath", () => {
	const settings = (entries: unknown[]) => JSON.stringify(entries.map((buildSettings) => ({ buildSettings })));

	it("joins the build folder and the product name of the target with the app's bundle ID", () => {
		const json = settings([
			{
				FULL_PRODUCT_NAME: "Helper.app",
				PRODUCT_BUNDLE_IDENTIFIER: "com.example.helper",
				TARGET_BUILD_DIR: "/b",
			},
			{ FULL_PRODUCT_NAME: "Example.app", PRODUCT_BUNDLE_IDENTIFIER: "com.example.app", TARGET_BUILD_DIR: "/b" },
		]);
		expect(builtProductPath(json, "com.example.app")).toBe("/b/Example.app");
	});

	it("falls back to the first app, and ignores products that are not apps", () => {
		const json = settings([
			{ FULL_PRODUCT_NAME: "Lib.framework", TARGET_BUILD_DIR: "/b" },
			{ FULL_PRODUCT_NAME: "Other.app", TARGET_BUILD_DIR: "/b" },
		]);
		expect(builtProductPath(json, "com.example.app")).toBe("/b/Other.app");
	});

	it("finds nothing in text that is not that, or with no build folder", () => {
		expect(builtProductPath("not json", "x")).toBeUndefined();
		expect(builtProductPath("{}", "x")).toBeUndefined();
		expect(builtProductPath("[]", "x")).toBeUndefined();
		expect(builtProductPath(JSON.stringify([null, 3]), "x")).toBeUndefined();
		expect(builtProductPath(settings([{ FULL_PRODUCT_NAME: "A.app" }]), "x")).toBeUndefined();
	});
});

describe("signedBuildArgs for a workspace", () => {
	it("names the workspace", () => {
		const workspace = { ...app, container: { kind: "workspace" as const, path: "My App.xcworkspace" } };
		expect(signedBuildArgs(workspace, "id=abc", "/cache/dd", false).slice(1, 3)).toEqual([
			"-workspace",
			"My App.xcworkspace",
		]);
	});
});
