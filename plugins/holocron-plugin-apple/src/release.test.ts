import type { NativeApp, NativeReleaseOptions } from "@theholocron/cli";
import { describe, expect, it, vi } from "vitest";

import { SECRET_KEY_TEXT } from "./asc.testing.js";
import { AppleNative } from "./capabilities/native.js";
import { fakeMachine, type MachineOptions } from "./machine.testing.js";

const BLOCK = {
	platform: "ios",
	project: "Example.xcodeproj",
	scheme: "Example",
	bundleId: "com.example.app",
	testflightGroup: "Team",
};

const app = (options: Record<string, unknown> = {}): NativeApp => ({
	name: "ios",
	dir: "/repo/apps/ios",
	repoRoot: "/repo",
	options: { ...BLOCK, ...options },
});

/** A clean checkout: `git status --porcelain` prints nothing. */
const CLEAN = (program: string) => (program === "git" ? { stdout: "" } : undefined);

function setup(over: MachineOptions = {}) {
	const machine = fakeMachine({ capture: CLEAN, ...over });
	return { ...machine, native: new AppleNative(machine.ctx) };
}

const run = (over: Partial<NativeReleaseOptions> = {}): NativeReleaseOptions => ({
	dryRun: false,
	allowDirty: false,
	...over,
});

const release = (
	m: ReturnType<typeof setup>,
	target: "preview" | "production" = "preview",
	options: Partial<NativeReleaseOptions> = {},
	over: Record<string, unknown> = {}
) => m.native.release(app(over), target, run(options));

describe("release locking", () => {
	it("refuses an overlapping production release before reading the next build number", async () => {
		const m = setup();
		const [preview, production] = await Promise.all([release(m), release(m, "production")]);
		expect(preview.status).toBe("ok");
		expect(production.status).toBe("fail");
		expect(production.message).toContain("another release of com.example.app");
		expect(m.asc.calls.filter((call) => call === "builds.latestNumber")).toHaveLength(1);
		expect(m.calls.stream).toHaveLength(2);
	});

	it("allows a later release when the prior release failed", async () => {
		const m = setup({ streams: [{ code: 65 }] });
		expect((await release(m)).status).toBe("fail");
		expect((await release(m)).status).toBe("ok");
	});

	it("does not take a lock for a dry run", async () => {
		const m = setup();
		expect((await release(m, "preview", { dryRun: true })).status).toBe("ok");
		expect(m.ctx.files.tryCreateLock).not.toHaveBeenCalled();
	});
});

describe("release to TestFlight", () => {
	it("archives with the next build number, exports to upload, waits for Apple and adds the build to the group", async () => {
		const m = setup();
		const result = await release(m);
		expect(result).toMatchObject({
			status: "ok",
			message: 'uploaded build 42 and added it to the "Team" group',
		});
		const [archive, exported] = m.calls.stream;
		expect(archive).toMatchObject({ program: "xcodebuild", cwd: "/repo/apps/ios" });
		expect(archive!.args.slice(0, 1)).toEqual(["archive"]);
		expect(archive!.args).toContain("CURRENT_PROJECT_VERSION=42");
		expect(archive!.args).toContain("generic/platform=iOS");
		expect(archive!.args).toContain("-allowProvisioningUpdates");
		expect(exported!.args.slice(0, 1)).toEqual(["-exportArchive"]);
		expect(m.asc.calls).toEqual([
			"apps.findByBundleId",
			"betaGroups.list",
			"builds.latestNumber",
			"buildUploads.list",
			"builds.list",
			"betaGroups.addBuild g1 build-42",
			"betaGroups.hasBuild g1 build-42",
		]);
	});

	it("passes the configured signing team to the real archive command and export file", async () => {
		const developerTeamId = "ABC1234567";
		const m = setup();
		const answer = await release(m, "preview", {}, { developerTeamId });
		expect(answer.status).toBe("ok");
		expect(m.calls.stream[0]!.args).toContain(`DEVELOPMENT_TEAM=${developerTeamId}`);
		expect(m.calls.stream[0]!.args).toContain("CODE_SIGN_STYLE=Automatic");
		const lookup = m.calls.capture.find((call) => call.args.includes("-showBuildSettings"))!;
		expect(lookup.args[0]).toBe("archive");
		expect(lookup.args).toContain("CURRENT_PROJECT_VERSION=42");
		expect(lookup.args).toContain(`DEVELOPMENT_TEAM=${developerTeamId}`);
		const plist = m.written.find((file) => file.path.endsWith("ExportOptions.plist"))!;
		expect(plist.text).toContain(`<key>teamID</key>\n\t<string>${developerTeamId}</string>`);
		const dry = setup();
		const planned = await release(dry, "preview", { dryRun: true }, { developerTeamId });
		expect(planned.commands.join("\n")).toContain(`DEVELOPMENT_TEAM=${developerTeamId}`);
		expect(dry.calls.stream).toEqual([]);
	});

	it("rejects and removes a mismatched or timed-out configured-team archive before export and permits retry", async () => {
		for (const [response, message] of [
			[{ stdout: "999" }, "archive CFBundleVersion did not match"],
			[{ code: undefined, timedOut: true }, "archive validation exceeded its deadline"],
		] as const) {
			let rejectFirst = true;
			const m = setup({
				capture: (program, args) => {
					if (rejectFirst && program === "plutil" && args[1] === "CFBundleVersion") {
						rejectFirst = false;
						return response;
					}
					return CLEAN(program);
				},
			});
			const settings = { developerTeamId: "ABC1234567" };
			const answer = await release(m, "preview", {}, settings);
			expect(answer.status).toBe("fail");
			expect(answer.message).toContain(message);
			expect(m.calls.stream.map((call) => call.args[0])).toEqual(["archive"]);
			expect(m.written.some((file) => file.path.endsWith("ExportOptions.plist"))).toBe(false);
			const archived = m.calls.stream[0]!;
			const path = archived.args[archived.args.indexOf("-archivePath") + 1];
			expect(m.files.filter((entry) => entry === `remove ${path}`)).toHaveLength(2);
			expect((await release(m, "preview", {}, settings)).status).toBe("ok");
		}
	});

	it("runs preview gates before generation and between archive and export with the archive path", async () => {
		const m = setup();
		const releaseSettings = {
			buildNumberSetting: "RANDO_BUILD_NUMBER",
			buildNumberFormat: "integer",
			previewBuildSettings: { RANDO_APP_ICON: "AppIconBeta" },
			preArchive: ["./scripts/schema.sh"],
			postArchive: ["./scripts/check-archive.sh", "--testflight"],
		};
		const answer = await release(
			m,
			"preview",
			{},
			{ release: releaseSettings, generate: ["xcodegen", "generate"] }
		);
		expect(answer.status).toBe("ok");
		expect(m.calls.stream.map((call) => call.program)).toEqual([
			"./scripts/schema.sh",
			"xcodegen",
			"xcodebuild",
			"./scripts/check-archive.sh",
			"xcodebuild",
		]);
		const archive = m.calls.stream[2]!;
		const path = archive.args[archive.args.indexOf("-archivePath") + 1]!;
		expect(archive.args).toContain("RANDO_BUILD_NUMBER=42");
		expect(archive.args).toContain("RANDO_APP_ICON=AppIconBeta");
		expect(m.calls.stream[3]!.args).toEqual(["--testflight", path]);
		expect(m.calls.stream[0]!.cwd).toBe("/repo/apps/ios");
		expect(m.calls.stream[3]!.cwd).toBe("/repo/apps/ios");
		expect(m.files.filter((entry) => entry === "remove /tmp/holocron-apple-test")).toHaveLength(2);
		expect(
			m.events.filter(
				(event) =>
					event.includes("AuthKey.p8") ||
					event === "remove /tmp/holocron-apple-test" ||
					event.includes("./scripts/check-archive.sh") ||
					event === "stream xcodebuild archive" ||
					event === "stream xcodebuild -exportArchive"
			)
		).toEqual([
			"write /tmp/holocron-apple-test/AuthKey.p8",
			"stream xcodebuild archive",
			"remove /tmp/holocron-apple-test",
			"stream ./scripts/check-archive.sh --testflight",
			"write /tmp/holocron-apple-test/AuthKey.p8",
			"stream xcodebuild -exportArchive",
			"remove /tmp/holocron-apple-test",
		]);
		expect(vi.mocked(m.runner.stream).mock.calls[0]?.[2]?.timeoutMs).toBe(300_000);
		expect(vi.mocked(m.runner.stream).mock.calls[3]?.[2]?.timeoutMs).toBe(300_000);
		const dry = setup();
		const plan = await release(dry, "preview", { dryRun: true }, { release: releaseSettings });
		expect(plan.commands[0]).toContain("./scripts/schema.sh");
		expect(plan.commands[2]).toContain("./scripts/check-archive.sh --testflight");
		expect(dry.calls.stream).toEqual([]);
	});

	it("refuses a dotted ASC build number for an integer-only app before running a gate or Xcode", async () => {
		const m = setup({ asc: { latest: "1.2.9" } });
		const answer = await release(m, "preview", {}, { release: { buildNumberFormat: "integer" } });
		expect(answer.status).toBe("fail");
		expect(answer.message).toContain("requires an integer build number");
		expect(m.calls.stream).toEqual([]);
	});

	it("stops on a pre- or post-archive hook deadline, cleans up the archive and permits a retry", async () => {
		const settings = {
			preArchive: ["./scripts/schema.sh"],
			postArchive: ["./scripts/check.sh"],
			hookTimeoutMs: 25,
		};
		for (const streams of [
			[{ code: undefined, timedOut: true as const }],
			[{ code: 0 }, { code: 0 }, { code: undefined, timedOut: true as const }],
		]) {
			const m = setup({ streams });
			const failed = await release(m, "preview", {}, { release: settings });
			expect(failed.message).toContain("exceeded its deadline");
			expect(failed.status).toBe("fail");
			expect(m.calls.stream.some((call) => call.args.includes("-exportArchive"))).toBe(false);
			const hookCalls = vi.mocked(m.runner.stream).mock.calls.filter(([program]) => program.startsWith("./"));
			expect(hookCalls.every((call) => call[2]?.timeoutMs === 25)).toBe(true);
			const archiveRemovals = m.files.filter(
				(entry) => entry.startsWith("remove ") && entry.endsWith(".xcarchive")
			);
			expect(archiveRemovals).toHaveLength(streams.length === 1 ? 0 : 2);
			expect((await release(m, "preview", {}, { release: settings })).status).toBe("ok");
		}
	});

	it("prevents export when either preview gate exits with a nonzero code", async () => {
		const releaseSettings = { preArchive: ["./scripts/schema.sh"], postArchive: ["./scripts/check.sh"] };
		for (const streams of [[{ code: 2 }], [{ code: 0 }, { code: 0 }, { code: 3 }]]) {
			const m = setup({ streams });
			const answer = await release(m, "preview", {}, { release: releaseSettings });
			expect(answer.status).toBe("fail");
			expect(answer.message).toContain("nothing was uploaded");
			expect(m.calls.stream.some((call) => call.args.includes("-exportArchive"))).toBe(false);
			expect(m.written.some((file) => file.path.endsWith("ExportOptions.plist"))).toBe(false);
		}
	});

	it("changes no file: the build number is a build setting, and nothing is written but the key and the options", async () => {
		const m = setup();
		await release(m);
		expect(m.written.map((file) => file.path.split("/").at(-1))).toEqual([
			"AuthKey.p8",
			"AuthKey.p8",
			"ExportOptions.plist",
		]);
		expect(m.files.filter((line) => line.startsWith("rename"))).toEqual([]);
	});

	it("asks Xcode to upload, through the export options, and not to export a file", async () => {
		const m = setup();
		await release(m);
		const optionsFile = m.written.find((file) => file.path.endsWith("ExportOptions.plist"))!;
		const exported = m.calls.stream.find((call) => call.args[0] === "-exportArchive")!;
		expect(exported.args[exported.args.indexOf("-exportOptionsPlist") + 1]).toBe(optionsFile.path);
		const plist = optionsFile.text;
		expect(plist).toContain("<key>destination</key>\n\t<string>upload</string>");
		expect(plist).toContain("<string>app-store-connect</string>");
		expect(plist).toContain("<key>testFlightInternalTestingOnly</key>\n\t<true/>");
		expect(plist).toContain("<key>manageAppVersionAndBuildNumber</key>\n\t<false/>");
	});

	it("hands Xcode the key as a file in a private folder, removes the folder afterwards, and never prints the key", async () => {
		const lines: string[] = [];
		const m = setup();
		const result = await release(m, "preview", { onOutput: (line) => lines.push(line) });
		const keyFile = m.written.find((file) => file.path.endsWith("AuthKey.p8"))!;
		expect(keyFile.text).toBe(SECRET_KEY_TEXT);
		expect(keyFile.path.startsWith("/tmp/holocron-apple-test/")).toBe(true);
		for (const call of m.calls.stream) {
			expect(call.args).toContain("-authenticationKeyPath");
			expect(call.args).toContain(keyFile.path);
			expect(call.args).not.toContain(SECRET_KEY_TEXT);
		}
		expect(m.files).toContain("remove /tmp/holocron-apple-test");
		expect([...lines, result.message, ...result.commands].join("\n")).not.toContain(SECRET_KEY_TEXT);
		expect(result.commands.join("\n")).not.toContain(keyFile.path);
		expect(result.commands.join("\n")).toContain("<key file>");
	});

	it("removes the key when the archive fails, and says nothing was uploaded", async () => {
		const m = setup({ streams: [{ code: 65 }] });
		const result = await release(m);
		expect(result).toMatchObject({
			status: "fail",
			message: "xcodebuild archive exited with code 65; nothing was uploaded",
		});
		expect(m.calls.stream).toHaveLength(1);
		expect(m.files).toContain("remove /tmp/holocron-apple-test");
		expect(m.asc.calls).not.toContain("betaGroups.addBuild g1 build-42");
	});

	it("fails when the upload does not finish, and still removes the key", async () => {
		const m = setup({ streams: [{ code: 0 }, { code: 70 }] });
		const result = await release(m);
		expect(result.message).toBe("xcodebuild -exportArchive exited with code 70; the upload did not finish");
		expect(m.files).toContain("remove /tmp/holocron-apple-test");
	});

	it("runs the generate command first, and stops when it fails", async () => {
		const ok = setup();
		await release(ok, "preview", {}, { generate: ["xcodegen", "generate"] });
		expect(ok.calls.stream.map((call) => call.program)).toEqual(["xcodegen", "xcodebuild", "xcodebuild"]);
		const broken = setup({ streams: [{ code: 2 }] });
		const result = await release(broken, "preview", {}, { generate: ["xcodegen", "generate"] });
		expect(result.message).toBe("xcodegen exited with code 2");
		expect(broken.written).toEqual([]);
	});

	it("starts at build 1 when Apple has none, and counts on from a dotted number", async () => {
		const first = setup({ asc: { latest: "" } });
		await release(first);
		expect(first.calls.stream[0]!.args).toContain("CURRENT_PROJECT_VERSION=1");
	});

	it("waits while Apple has not got the build or is processing it, with progress, and goes on when it is valid", async () => {
		const lines: string[] = [];
		const m = setup({ asc: { buildStates: ["none", "PROCESSING", "VALID"] } });
		const result = await release(m, "preview", { onOutput: (line) => lines.push(line) });
		expect(result.status).toBe("ok");
		expect(lines).toContain("Waiting for Apple to receive build 42");
		expect(lines).toContain("Apple has build 42: PROCESSING");
		expect(m.asc.clock() - Date.parse("2026-01-01T00:00:00Z")).toBe(60_000);
	});

	it("reports preview delivery as unconfirmed when Apple is still processing at the deadline", async () => {
		const m = setup({ asc: { buildStates: ["PROCESSING"], timeoutMs: 3 * 60_000 } });
		const result = await release(m);
		expect(result.status).toBe("fail");
		expect(result.message).toContain("uploaded build 42; Apple had not finished processing it after 3 minutes");
		expect(result.message).toContain("https://appstoreconnect.apple.com/apps/100/testflight");
		expect(m.asc.calls.some((call) => call.startsWith("betaGroups.addBuild"))).toBe(false);
	});

	it("requires exact group membership on read-back rather than a successful assignment alone", async () => {
		const delayed = setup({ asc: { groupMembership: [false, true] } });
		expect((await release(delayed)).status).toBe("ok");
		expect(delayed.asc.calls.filter((call) => call.startsWith("betaGroups.hasBuild"))).toHaveLength(2);
		const missing = setup({ asc: { groupMembership: [false] } });
		const result = await release(missing);
		expect(result.status).toBe("fail");
		expect(result.message).toContain("group membership is not confirmed");
		expect(missing.asc.calls.filter((call) => call.startsWith("betaGroups.hasBuild"))).toHaveLength(5);
	});

	it("checks existing uploads before archive and refuses an unresolved upload or malformed metadata", async () => {
		const upload = { id: "u1", version: "1.2.0", buildNumber: "42", platform: "IOS" as const, state: "PROCESSING" };
		for (const existing of [upload, { ...upload, state: "COMPLETE" }, { ...upload, buildNumber: "bad" }]) {
			const m = setup({ asc: { uploads: [existing] } });
			expect((await release(m)).status).toBe("fail");
			expect(m.calls.stream).toEqual([]);
		}
		for (const existing of [
			{ ...upload, platform: "MAC_OS" as const },
			{ ...upload, state: "COMPLETE", buildNumber: "41" },
		]) {
			const m = setup({ asc: { uploads: [existing] } });
			expect((await release(m)).status).toBe("ok");
		}
		const failed = setup({ asc: { uploads: [{ ...upload, state: "FAILED" }], processedBuildNumber: "43" } });
		expect((await release(failed)).status).toBe("ok");
		expect(failed.calls.stream[0]!.args).toContain("CURRENT_PROJECT_VERSION=43");
	});

	it("reconciles uploads whose platform is unknown for every non-iOS release", async () => {
		const unknown = { id: "unknown", version: "1.2.0", buildNumber: "42", state: "PROCESSING" };
		for (const platform of ["macos", "tvos", "visionos"] as const) {
			const pending = setup({ asc: { uploads: [unknown] } });
			expect((await release(pending, "preview", {}, { platform })).status).toBe("fail");
			expect(pending.calls.stream).toEqual([]);
			const completed = setup({ asc: { uploads: [{ ...unknown, state: "COMPLETE", buildNumber: "41" }] } });
			expect((await release(completed, "preview", {}, { platform })).status).toBe("ok");
			const failed = setup({
				asc: { uploads: [{ ...unknown, state: "FAILED" }], processedBuildNumber: "43" },
			});
			expect((await release(failed, "preview", {}, { platform })).status).toBe("ok");
			expect(failed.calls.stream[0]!.args).toContain("CURRENT_PROJECT_VERSION=43");
		}
	});

	it("refuses expired or ambiguous processed builds and ambiguous internal groups", async () => {
		for (const asc of [
			{ expired: true },
			{ duplicateBuild: true },
			{
				groups: [
					{ id: "g1", name: "Team", isInternal: true },
					{ id: "g2", name: "Team", isInternal: true },
				],
			},
		]) {
			const m = setup({ asc });
			expect((await release(m)).status).toBe("fail");
			expect(m.asc.calls.some((call) => call.startsWith("betaGroups.addBuild"))).toBe(false);
		}
	});

	it("fails, naming where to look, when Apple cannot process the build", async () => {
		const m = setup({ asc: { buildStates: ["FAILED"] } });
		const result = await release(m);
		expect(result.status).toBe("fail");
		expect(result.message).toBe(
			"Apple could not process build 42 (FAILED); see https://appstoreconnect.apple.com/apps/100/testflight"
		);
	});
});

describe("release refusals", () => {
	it("refuses a checkout with uncommitted changes before anything is built, unless --allow-dirty", async () => {
		const dirty = (program: string) => (program === "git" ? { stdout: " M a.swift\n?? b.swift\n" } : undefined);
		const refused = setup({ capture: dirty });
		const result = await release(refused);
		expect(result.status).toBe("fail");
		expect(result.message).toBe(
			"the checkout has 2 uncommitted changes; commit them, or pass --allow-dirty. Nothing was built"
		);
		expect(refused.calls.stream).toEqual([]);
		expect(refused.asc.calls).toEqual([]);
		const allowed = setup({ capture: dirty });
		expect((await release(allowed, "preview", { allowDirty: true })).status).toBe("ok");
		const one = setup({ capture: (program) => (program === "git" ? { stdout: " M a.swift\n" } : undefined) });
		expect((await release(one)).message).toContain("1 uncommitted change;");
	});

	it("fails when git cannot say", async () => {
		const m = setup({ capture: (program) => (program === "git" ? { code: 128 } : undefined) });
		expect((await release(m)).message).toBe("git status exited with code 128; nothing was built");
	});

	it("names the variables, and no value, when there is no key", async () => {
		const m = setup({ asc: { key: false } });
		const result = await release(m);
		expect(result.status).toBe("fail");
		expect(result.message).toContain(
			"no App Store Connect key: set HOLOCRON_APP_STORE_CONNECT_KEY_ID, HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY"
		);
		expect(m.calls.stream).toEqual([]);
	});

	it("fails when the team has no app for the bundle ID", async () => {
		const m = setup({ asc: { app: null } });
		expect((await release(m)).message).toBe(
			"App Store Connect has no app for com.example.app; make it there first. Nothing was built"
		);
		expect(m.calls.stream).toEqual([]);
	});

	it("fails before building when the TestFlight group is not an internal group of that name", async () => {
		const m = setup({
			asc: {
				groups: [
					{ id: "g9", name: "Team", isInternal: false },
					{ id: "g1", name: "Staff", isInternal: true },
				],
			},
		});
		const result = await release(m);
		expect(result.status).toBe("fail");
		expect(result.message).toBe(
			'ios has no internal TestFlight group named "Team" (internal groups: Staff). Nothing was built'
		);
		expect(m.calls.stream).toEqual([]);
		const none = setup({ asc: { groups: [] } });
		expect((await release(none)).message).toContain("internal groups: none");
	});

	it("needs the group named in the config for a preview, and no group for the App Store", async () => {
		const m = setup();
		const result = await m.native.release(app({ testflightGroup: undefined }), "preview", run());
		expect(result.message).toMatch(/apps\[ios\]\.apple\.testflightGroup` must name the internal TestFlight group/);
		const store = setup();
		expect((await store.native.release(app({ testflightGroup: undefined }), "production", run())).status).toBe(
			"ok"
		);
	});

	it("fails when the newest build number cannot be counted on from", async () => {
		const m = setup({ asc: { latest: "beta" } });
		const result = await release(m);
		expect(result.message).toBe(
			"could not work out the next build number from the newest one Apple has. Nothing was built"
		);
		expect(m.calls.stream).toEqual([]);
	});

	it("says a watchOS app is delivered inside its iOS app", async () => {
		const m = setup();
		const result = await m.native.release(app({ platform: "watchos" }), "preview", run());
		expect(result.message).toBe("a watchos app is delivered inside its iOS app; release the iOS app instead");
	});

	it("is skipped off a Mac, and a config mistake is named", async () => {
		const off = setup({ platform: "linux" });
		expect((await release(off)).message).toBe("releasing an Apple app needs a Mac with Xcode (this is linux)");
		const wrong = setup();
		expect((await wrong.native.release(app({ scheme: "" }), "preview", run())).message).toMatch(/apple\.scheme/);
	});

	it("reports safe HTTP status and omits API error bodies", async () => {
		for (const [fails, detail] of [
			[{ status: 401, message: "Provider error", details: "SENSITIVE_DETAILS" }, "HTTP 401"],
			["SENSITIVE_MESSAGE", "could not be completed"],
		] as const) {
			const m = setup({ asc: { fails } });
			const answer = await release(m);
			expect(answer.status).toBe("fail");
			expect(answer.message).toContain(detail);
			expect(JSON.stringify(answer)).not.toContain("SENSITIVE_DETAILS");
			expect(JSON.stringify(answer)).not.toContain("SENSITIVE_MESSAGE");
			expect(m.written).toEqual([]);
		}
	});
});

describe("release to the App Store", () => {
	const production = (m: ReturnType<typeof setup>, over: Record<string, unknown> = {}) =>
		release(m, "production", {}, over);

	it("attaches the build to the draft that is there, never submits, and says what a person still has to do", async () => {
		const draft = { id: "v1", versionString: "1.2.0", platform: "IOS" as const, state: "PREPARE_FOR_SUBMISSION" };
		const m = setup({ asc: { draft } });
		const result = await production(m);
		expect(result.status).toBe("ok");
		expect(result.message).toContain(
			"attached it to the 1.2.0 draft at https://appstoreconnect.apple.com/apps/100/appstore"
		);
		expect(result.message).toContain("release notes and screenshots");
		expect(result.message).toContain("encryption, privacy and age-rating answers");
		expect(result.message).toContain("Nothing was submitted or released.");
		expect(m.asc.calls).toContain("appStoreVersions.attachBuild v1 build-42");
		expect(m.asc.calls.some((call) => /submit|release|review/i.test(call))).toBe(false);
	});

	it("exports an App Store eligible archive without changing its build number", async () => {
		const m = setup();
		await production(m);
		const optionsFile = m.written.find((file) => file.path.endsWith("ExportOptions.plist"))!;
		const exported = m.calls.stream.find((call) => call.args[0] === "-exportArchive")!;
		expect(exported.args[exported.args.indexOf("-exportOptionsPlist") + 1]).toBe(optionsFile.path);
		const plist = optionsFile.text;
		expect(plist).not.toContain("testFlightInternalTestingOnly");
		expect(plist).toContain("<key>manageAppVersionAndBuildNumber</key>\n\t<false/>");
	});

	it("uses the same restricted environment for the marketing version probe and archive", async () => {
		vi.stubEnv("XCODE_XCCONFIG_FILE", "/untrusted/config.xcconfig");
		vi.stubEnv("HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY", "not-for-child-processes");
		try {
			const m = setup();
			expect((await production(m)).status).toBe("ok");
			const probe = vi
				.mocked(m.runner.capture)
				.mock.calls.find(([, args]) => args.includes("-showBuildSettings"));
			const archive = vi.mocked(m.runner.stream).mock.calls.find(([, args]) => args[0] === "archive");
			expect(probe?.[2]?.env).toBeDefined();
			expect(probe?.[2]?.env).toEqual(archive?.[2]?.env);
			expect(probe?.[2]?.env).not.toHaveProperty("XCODE_XCCONFIG_FILE");
			expect(probe?.[2]?.env).not.toHaveProperty("HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY");
		} finally {
			vi.unstubAllEnvs();
		}
	});

	it("does not restrict production numbering or run preview-only hooks", async () => {
		const m = setup({ asc: { latest: "1.2.9" } });
		await production(m, {
			release: {
				buildNumberSetting: "EXAMPLE_BUILD_NUMBER",
				buildNumberFormat: "integer",
				preArchive: ["./scripts/schema.sh"],
			},
		});
		expect(m.calls.stream.find((call) => call.args[0] === "archive")?.args).toContain(
			"EXAMPLE_BUILD_NUMBER=1.2.10"
		);
		expect(m.calls.stream.some((call) => call.program === "./scripts/schema.sh")).toBe(false);
	});

	it("keeps the original default-build version context for production without an explicit team", async () => {
		const m = setup({
			capture: (program, args) => {
				if (program === "xcodebuild" && args.includes("-showBuildSettings")) {
					const hasReleaseOverride = args.includes("archive") || args.includes("EXAMPLE_BUILD_NUMBER=42");
					return {
						stdout: JSON.stringify([
							{
								buildSettings: {
									PRODUCT_BUNDLE_IDENTIFIER: "com.example.app",
									MARKETING_VERSION: hasReleaseOverride ? "2.0.0" : "1.2.0",
								},
							},
						]),
					};
				}
				return CLEAN(program);
			},
		});
		const answer = await production(m, { release: { buildNumberSetting: "EXAMPLE_BUILD_NUMBER" } });
		expect(answer.status).toBe("ok");
		const lookup = m.calls.capture.find((call) => call.args.includes("-showBuildSettings"))!;
		expect(lookup.args).not.toContain("archive");
		expect(lookup.args).not.toContain("EXAMPLE_BUILD_NUMBER=42");
		expect(m.calls.stream[0]!.args).toContain("EXAMPLE_BUILD_NUMBER=42");
		expect(m.asc.calls).toContain("appStoreVersions.createDraft IOS 1.2.0");
	});

	it("makes the draft from the app's marketing version when there is none", async () => {
		const m = setup();
		const result = await production(m);
		expect(m.asc.calls).toContain("appStoreVersions.createDraft IOS 1.2.0");
		expect(m.asc.calls).toContain("appStoreVersions.attachBuild v-new build-42");
		expect(result.message).toContain("1.2.0 draft");
	});

	it("does not ask for a TestFlight group, and adds the build to none", async () => {
		const m = setup();
		await production(m, { testflightGroup: undefined });
		expect(m.asc.calls).not.toContain("betaGroups.list");
	});

	it("fails before building when the marketing version cannot be read", async () => {
		const m = setup({
			capture: (program, args) => {
				if (program === "git") return { stdout: "" };
				return args.includes("-showBuildSettings") ? { stdout: "[]" } : undefined;
			},
		});
		const result = await production(m);
		expect(result.message).toContain("could not read the app's marketing version");
		expect(m.calls.stream).toEqual([]);
	});

	it("leaves the draft alone when Apple has not finished processing in time", async () => {
		const m = setup({ asc: { buildStates: ["PROCESSING"], timeoutMs: 60_000 } });
		const result = await production(m);
		expect(result.message).toContain("attach it to the version there when it is ready");
		expect(m.asc.calls.some((call) => call.startsWith("appStoreVersions.attachBuild"))).toBe(false);
	});
});

describe("release dry run", () => {
	it("prints the commands with the key and the build number left out, needs no key and calls nobody", async () => {
		const m = setup({ platform: "linux", asc: { key: false } });
		const result = await release(m, "preview", { dryRun: true });
		expect(result.status).toBe("ok");
		expect(result.message).toBe("would release ios to TestFlight");
		expect(result.commands.join("\n")).toContain("'CURRENT_PROJECT_VERSION=<next build number>'");
		expect(result.commands.join("\n")).toContain("'<key file>'");
		expect(m.calls.stream).toEqual([]);
		expect(m.calls.capture).toEqual([]);
		expect(m.asc.calls).toEqual([]);
		expect(m.written).toEqual([]);
	});

	it("says a production release is a draft that is never submitted, and prints the generate command", async () => {
		const m = setup();
		const result = await release(m, "production", { dryRun: true }, { generate: ["xcodegen", "generate"] });
		expect(result.message).toBe("would release ios to the App Store (a draft, never submitted)");
		expect(result.commands[0]).toBe("xcodegen generate");
	});

	it("still refuses what it can tell without a key: a platform that cannot be released and a missing group name", async () => {
		const m = setup();
		expect((await m.native.release(app({ platform: "watchos" }), "preview", run({ dryRun: true }))).status).toBe(
			"fail"
		);
		expect(
			(await m.native.release(app({ testflightGroup: undefined }), "preview", run({ dryRun: true }))).status
		).toBe("fail");
	});
});

describe("release to the App Store, when xcodebuild cannot say the version", () => {
	it("fails before building when it exits with an error", async () => {
		const m = setup({
			capture: (program, args) => {
				if (program === "git") return { stdout: "" };
				return args.includes("-showBuildSettings") ? { code: 1 } : undefined;
			},
		});
		const result = await release(m, "production");
		expect(result.message).toContain("could not read the app's marketing version");
		expect(m.calls.stream).toEqual([]);
	});
});
