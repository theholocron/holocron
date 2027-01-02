import type { NativeApp } from "@theholocron/cli";
import { describe, expect, it } from "vitest";

import { AppleConfigError, parseAppleApp } from "./apple-app.js";

const app = (options: Record<string, unknown>): NativeApp => ({
	name: "ios",
	dir: "/repo/apps/ios",
	repoRoot: "/repo",
	options,
});

const VALID = { platform: "ios", project: "Example.xcodeproj", scheme: "Example", bundleId: "com.example.app" };

const message = (options: Record<string, unknown>): string => {
	try {
		parseAppleApp(app(options));
	} catch (error) {
		expect(error).toBeInstanceOf(AppleConfigError);
		return (error as Error).message;
	}
	return "";
};

describe("parseAppleApp", () => {
	it("reads a project app and a workspace app", () => {
		expect(parseAppleApp(app(VALID))).toEqual({
			name: "ios",
			dir: "/repo/apps/ios",
			repoRoot: "/repo",
			platform: "ios",
			container: { kind: "project", path: "Example.xcodeproj" },
			scheme: "Example",
			bundleId: "com.example.app",
			requires: [],
		});
		const { project: _project, ...rest } = VALID;
		expect(parseAppleApp(app({ ...rest, workspace: "Example.xcworkspace" })).container).toEqual({
			kind: "workspace",
			path: "Example.xcworkspace",
		});
	});

	it("keeps the optional fields: generate, requires and simulator", () => {
		const parsed = parseAppleApp(
			app({
				...VALID,
				generate: ["xcodegen", "generate", "--quiet"],
				requires: [
					{ path: "Artwork/Icons.xcassets", hint: "Copy it from the design folder." },
					{ path: "Other" },
				],
				simulator: "iPhone 17",
			})
		);
		expect(parsed.generate).toEqual(["xcodegen", "generate", "--quiet"]);
		expect(parsed.requires).toEqual([
			{ path: "Artwork/Icons.xcassets", hint: "Copy it from the design folder." },
			{ path: "Other" },
		]);
		expect(parsed.simulator).toBe("iPhone 17");
	});

	it("accepts every platform", () => {
		for (const platform of ["ios", "macos", "visionos", "watchos", "tvos"]) {
			expect(parseAppleApp(app({ ...VALID, platform })).platform).toBe(platform);
		}
	});

	it("names the field of each mistake", () => {
		expect(message({ ...VALID, platform: "android" })).toMatch(
			/apps\[ios\]\.apple\.platform` must be one of ios, macos/
		);
		expect(message({ ...VALID, workspace: "A.xcworkspace" })).toMatch(/exactly one of `project` and `workspace`/);
		const { project: _project, ...none } = VALID;
		expect(message(none)).toMatch(/exactly one of/);
		expect(message({ ...VALID, project: " " })).toMatch(/\.project` must be a path/);
		expect(message({ ...VALID, scheme: "" })).toMatch(/\.scheme/);
		expect(message({ ...VALID, bundleId: 3 })).toMatch(/\.bundleId/);
		expect(message({ ...VALID, generate: [] })).toMatch(/\.generate` must be a command as a list/);
		expect(message({ ...VALID, generate: "xcodegen generate" })).toMatch(/\.generate/);
		expect(message({ ...VALID, requires: "Artwork" })).toMatch(/\.requires` must be a list/);
		expect(message({ ...VALID, requires: [{ hint: "x" }] })).toMatch(/requires\[0\]\.path/);
		expect(message({ ...VALID, requires: ["Artwork"] })).toMatch(/requires\[0\]\.path/);
		expect(message({ ...VALID, requires: [{ path: "a", hint: 1 }] })).toMatch(/requires\[0\]\.hint/);
		expect(message({ ...VALID, simulator: "" })).toMatch(/\.simulator/);
	});
});

describe("parseAppleApp and the TestFlight group", () => {
	it("keeps the internal group's name, and names the field when it is wrong", () => {
		expect(parseAppleApp(app({ ...VALID, testflightGroup: "Team" })).testflightGroup).toBe("Team");
		expect(message({ ...VALID, testflightGroup: "" })).toMatch(
			/\.testflightGroup` must be the internal TestFlight group's name/
		);
	});
});

describe("explicit Developer Team ID", () => {
	it("keeps a checked team ID and names its field for other formats", () => {
		expect(parseAppleApp(app({ ...VALID, developerTeamId: "ABC1234567" })).developerTeamId).toBe("ABC1234567");
		for (const developerTeamId of [
			"",
			"abc1234567",
			"ABC123456",
			"ABC1234567\n",
			"ABC1234567\r\n",
			"ABC1234567\u2028",
			"ABC1234567\u2029",
			"00000000-0000-4000-8000-000000000000",
			1234567890,
			null,
		]) {
			expect(message({ ...VALID, developerTeamId })).toMatch(
				/\.developerTeamId` must be a ten-character Apple Developer Team ID/
			);
		}
	});
});

describe("consumer release settings", () => {
	it("accepts literal preview settings and app-relative hooks", () => {
		const release = {
			buildNumberSetting: "RANDO_BUILD_NUMBER",
			buildNumberFormat: "integer",
			previewBuildSettings: { RANDO_APP_ICON: "AppIconBeta" },
			preArchive: ["./scripts/schema.sh"],
			postArchive: ["./scripts/check-archive.sh", "--testflight"],
			hookTimeoutMs: 20_000,
		};
		expect(parseAppleApp(app({ ...VALID, release })).release).toEqual(release);
		expect(parseAppleApp(app({ ...VALID, release: {} })).release).toEqual({});
		expect(
			parseAppleApp(app({ ...VALID, release: { buildNumberSetting: "CURRENT_PROJECT_VERSION" } })).release
		).toEqual({ buildNumberSetting: "CURRENT_PROJECT_VERSION" });
	});

	it("names unsupported release settings and prevents argument interpolation or signing overrides", () => {
		for (const release of [
			null,
			[],
			"release",
			{ typo: true },
			{ buildNumberSetting: 3 },
			{ buildNumberFormat: "dotted" },
			{ hookTimeoutMs: "1000" },
			{ hookTimeoutMs: 1.5 },
			{ hookTimeoutMs: 0 },
			{ hookTimeoutMs: 900_001 },
			{ previewBuildSettings: { AD_HOC_CODE_SIGNING_ALLOWED: "YES" } },
			{ buildNumberSetting: "CODE_SIGN_IDENTITY" },
			{ buildNumberSetting: "APPLE_BUILD_NUMBER" },
			{ previewBuildSettings: [] },
			{ previewBuildSettings: { "-flag": "x" } },
			{ previewBuildSettings: { DEVELOPMENT_TEAM: "ABC1234567" } },
			{ buildNumberSetting: "RANDO_BUILD_NUMBER", previewBuildSettings: { RANDO_BUILD_NUMBER: "1" } },
			{ previewBuildSettings: { OTHERAPP_BUILD_NUMBER: "1" } },
			{ previewBuildSettings: { RANDO_ICON: 3 } },
			{ previewBuildSettings: { RANDO_ICON: "$(command)" } },
			{ previewBuildSettings: { RANDO_ICON: " AppIcon" } },
			{ preArchive: "script" },
			{ preArchive: [] },
			{ preArchive: ["./script", "$SECRET"] },
			{ preArchive: ["bash", "-c", "echo"] },
			{ preArchive: ["./../script"] },
			{ postArchive: ["./scripts/"] },
			{ postArchive: ["./script", 3] },
		]) {
			expect(message({ ...VALID, release })).toMatch(/\.release/);
		}
	});
});
