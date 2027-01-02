import { describe, expect, it, vi } from "vitest";

import type { AppleApp } from "./apple-app.js";
import { archiveProblem } from "./archive-validation.js";
import { fakeMachine } from "./machine.testing.js";
import type { CapturedResult, Runner } from "./shell.js";

const app: AppleApp = {
	name: "ios",
	dir: "/repo",
	repoRoot: "/repo",
	platform: "ios",
	container: { kind: "project", path: "Example.xcodeproj" },
	scheme: "Example",
	bundleId: "com.example.app",
	requires: [],
};

const responses: readonly (readonly [string, CapturedResult])[] = [
	["plutil ApplicationProperties.ApplicationPath", { code: 0, stdout: "Applications/My App.app\n", stderr: "" }],
	["plutil CFBundleIdentifier", { code: 0, stdout: "com.example.app\n", stderr: "" }],
	["plutil CFBundleVersion", { code: 0, stdout: "42\n", stderr: "" }],
	["plutil CFBundleShortVersionString", { code: 0, stdout: "1.2.0\n", stderr: "" }],
	["codesign --verify", { code: 0, stdout: "", stderr: "" }],
	["codesign --display", { code: 0, stdout: "", stderr: "Identifier=com.example.app\nTeamIdentifier=ABC1234567\n" }],
];

function setup(over?: { i: number; response: Partial<CapturedResult> }) {
	const answers = new Map(
		responses.map(([key, response], i) => [key, over?.i === i ? { ...response, ...over.response } : response])
	);
	const capture = vi.fn(
		async (program: string, args: readonly string[]) =>
			answers.get(`${program} ${program === "plutil" ? args[1] : args[0]}`) ?? { code: 1, stdout: "", stderr: "" }
	);
	const runner: Runner = { capture, stream: vi.fn() };
	return { capture, runner };
}

describe("archiveProblem", () => {
	it("does not supply a fabricated value for an unknown plist field in the fake machine", async () => {
		const m = fakeMachine();
		const output = await m.runner.capture("plutil", [
			"-extract",
			"OtherField",
			"raw",
			"-o",
			"-",
			"/archive/Info.plist",
		]);
		expect(output.stdout).toBe("");
	});

	it("refuses unexpected plist extraction requests in the argument-sensitive fixture", async () => {
		const m = setup();
		expect((await m.runner.capture("plutil", ["-extract", "OtherField"])).code).toBe(1);
	});

	it("checks the actual app plist and local recursive signature for iOS or macOS", async () => {
		for (const platform of ["ios", "macos"] as const) {
			const m = setup();
			const run = { cwd: "/repo", env: { PATH: "/safe" } };
			const bounded = { ...run, timeoutMs: 120_000 };
			expect(
				await archiveProblem(m.runner, run, { ...app, platform }, "/archive", "42", "1.2.0", "ABC1234567")
			).toBeUndefined();
			const product = "/archive/Products/Applications/My App.app";
			const plist = product + (platform === "macos" ? "/Contents/Info.plist" : "/Info.plist");
			expect(m.capture).toHaveBeenNthCalledWith(
				1,
				"plutil",
				["-extract", "ApplicationProperties.ApplicationPath", "raw", "-o", "-", "/archive/Info.plist"],
				bounded
			);
			expect(m.capture).toHaveBeenNthCalledWith(
				2,
				"plutil",
				["-extract", "CFBundleIdentifier", "raw", "-o", "-", plist],
				bounded
			);
			expect(m.capture).toHaveBeenNthCalledWith(
				3,
				"plutil",
				["-extract", "CFBundleVersion", "raw", "-o", "-", plist],
				bounded
			);
			expect(m.capture).toHaveBeenNthCalledWith(
				4,
				"plutil",
				["-extract", "CFBundleShortVersionString", "raw", "-o", "-", plist],
				bounded
			);
			expect(m.capture).toHaveBeenNthCalledWith(
				5,
				"codesign",
				["--verify", "--deep", "--strict", product],
				bounded
			);
			expect(m.capture).toHaveBeenNthCalledWith(6, "codesign", ["--display", "--verbose=4", product], bounded);
		}
	});

	it("stops at a deadline from any metadata or signature capture", async () => {
		for (let i = 0; i < responses.length; i++) {
			const m = setup({ i, response: { code: undefined, timedOut: true, stderr: "sensitive tool detail" } });
			expect(await archiveProblem(m.runner, {}, app, "/archive", "42", "1.2.0", "ABC1234567")).toBe(
				"archive validation exceeded its deadline"
			);
			expect(m.capture).toHaveBeenCalledTimes(i + 1);
		}
	});

	it("refuses unreadable, escaping, mismatched, or unverifiable archives without exposing command output", async () => {
		for (const [i, response] of [
			[0, { code: 1 }],
			[0, { stdout: "../Secret.app" }],
			[1, { code: 1 }],
			[1, { stdout: "sensitive-other-bundle" }],
			[2, { stdout: "43" }],
			[3, { stdout: "1.3.0" }],
			[4, { code: 1 }],
			[5, { code: 1 }],
			[5, { stderr: "TeamIdentifier=OTHERTEAM0\nIdentifier=com.example.app" }],
			[5, { stderr: "TeamIdentifier=ABC1234567\nIdentifier=sensitive-other-bundle" }],
		] as const) {
			const m = setup({ i, response });
			const problem = await archiveProblem(m.runner, {}, app, "/archive", "42", "1.2.0", "ABC1234567");
			expect(problem).toBeDefined();
			expect(problem).not.toContain("sensitive-other-bundle");
			expect(m.capture).toHaveBeenCalledTimes(i + 1);
		}
	});
});
