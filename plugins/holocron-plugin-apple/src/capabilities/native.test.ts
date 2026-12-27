import { readFileSync } from "node:fs";

import type { NativeApp } from "@theholocron/cli";
import { describe, expect, it, vi } from "vitest";

import { fakeMachine } from "../machine.testing.js";
import type { CapturedResult, ProcessResult, Runner } from "../shell.js";
import { type AppleContext, AppleNative } from "./native.js";

const SIMCTL = readFileSync(new URL("../fixtures/simctl-devices.json", import.meta.url), "utf8");

const BLOCK = { platform: "ios", project: "Example.xcodeproj", scheme: "Example", bundleId: "com.example.app" };

const app = (options: Record<string, unknown> = {}, dir = "/repo/apps/ios"): NativeApp => ({
	name: "ios",
	dir,
	repoRoot: "/repo",
	options: { ...BLOCK, ...options },
});

interface Calls {
	stream: { program: string; args: readonly string[]; cwd?: string }[];
	capture: { program: string; args: readonly string[] }[];
}

function context(
	over: {
		platform?: string;
		streams?: ProcessResult[];
		capture?: Partial<CapturedResult>;
		exists?: (path: string) => boolean;
	} = {}
) {
	const calls: Calls = { stream: [], capture: [] };
	const streams = [...(over.streams ?? [])];
	const runner: Runner = {
		stream: vi.fn(async (program, args, options) => {
			calls.stream.push({ program, args, ...(options?.cwd ? { cwd: options.cwd } : {}) });
			options?.onOutput?.(`${program} says hello`);
			return streams.shift() ?? { code: 0 };
		}),
		capture: vi.fn(async (program, args) => {
			calls.capture.push({ program, args });
			return { code: 0, stdout: SIMCTL, stderr: "", ...over.capture };
		}),
	};
	const ctx: AppleContext = {
		runner,
		platform: over.platform ?? "darwin",
		exists: over.exists ?? (() => true),
		cacheRoot: "/cache",
		files: fakeMachine().ctx.files,
		asc: fakeMachine().ctx.asc,
		installDir: "/Applications",
		env: () => undefined,
	};
	return { native: new AppleNative(ctx), calls, runner };
}

const RUN = { dryRun: false };

describe("AppleNative", () => {
	it("is the native capability of the apple provider", () => {
		const { native } = context();
		expect(native.key).toBe("native");
		expect(native.providerName).toBe("apple");
	});

	describe("build", () => {
		it("runs xcodebuild in the app's folder for the generic simulator, unsigned, and streams its output", async () => {
			const { native, calls } = context();
			const lines: string[] = [];
			const result = await native.build(app(), { dryRun: false, onOutput: (line) => lines.push(line) });
			expect(result.status).toBe("ok");
			expect(result.message).toBe("built ios (scheme Example)");
			expect(calls.stream).toHaveLength(1);
			expect(calls.stream[0]).toMatchObject({ program: "xcodebuild", cwd: "/repo/apps/ios" });
			expect(calls.stream[0]!.args).toContain("generic/platform=iOS Simulator");
			expect(calls.stream[0]!.args).toContain("CODE_SIGNING_ALLOWED=NO");
			expect(calls.capture).toEqual([]);
			expect(lines).toEqual(["xcodebuild says hello"]);
			expect(result.commands).toHaveLength(1);
			expect(result.commands[0]).toMatch(/^xcodebuild build -project Example\.xcodeproj -scheme Example/);
		});

		it("builds for this Mac with no simulator on macOS", async () => {
			const { native, calls } = context();
			await native.build(app({ platform: "macos" }), RUN);
			expect(calls.stream[0]!.args).toContain("platform=macOS");
		});

		it("builds for the simulator the config names", async () => {
			const { native, calls } = context();
			await native.build(app({ simulator: "iPhone 17" }), RUN);
			expect(calls.stream[0]!.args).toContain("platform=iOS Simulator,name=iPhone 17");
		});

		it("works in a folder whose path has a space, as one argument", async () => {
			const { native, calls } = context();
			const result = await native.build(app({ project: "My App.xcodeproj" }, "/repo/My Apps/ios"), RUN);
			expect(calls.stream[0]).toMatchObject({ cwd: "/repo/My Apps/ios" });
			expect(calls.stream[0]!.args).toContain("My App.xcodeproj");
			expect(result.commands[0]).toContain("'My App.xcodeproj'");
		});

		it("runs the generate command first, in the app's folder", async () => {
			const { native, calls } = context();
			const result = await native.build(app({ generate: ["xcodegen", "generate", "--quiet"] }), RUN);
			expect(calls.stream.map((call) => call.program)).toEqual(["xcodegen", "xcodebuild"]);
			expect(calls.stream[0]).toMatchObject({ args: ["generate", "--quiet"], cwd: "/repo/apps/ios" });
			expect(result.commands[0]).toBe("xcodegen generate --quiet");
		});

		it("stops after a generate that fails, and does not start xcodebuild", async () => {
			const { native, calls } = context({ streams: [{ code: 2 }] });
			const result = await native.build(app({ generate: ["xcodegen", "generate"] }), RUN);
			expect(result).toMatchObject({ status: "fail", message: "xcodegen exited with code 2" });
			expect(calls.stream).toHaveLength(1);
		});

		it("fails with the exit code when the build fails halfway", async () => {
			const { native } = context({ streams: [{ code: 65 }] });
			const result = await native.build(app(), RUN);
			expect(result).toMatchObject({ status: "fail", message: "xcodebuild exited with code 65" });
			expect(result.commands).toHaveLength(1);
		});

		it("says a stopped build was stopped, and where Xcode is missing says to install it", async () => {
			const stopped = await context({ streams: [{ code: undefined }] }).native.build(app(), RUN);
			expect(stopped.message).toBe("xcodebuild was stopped");
			const missing = await context({
				streams: [{ code: undefined, spawnError: "spawn xcodebuild ENOENT" }],
			}).native.build(app(), RUN);
			expect(missing.message).toMatch(/xcodebuild could not start \(spawn xcodebuild ENOENT\); install Xcode/);
		});

		it("stops before Xcode starts when a required file is missing, and prints the hint", async () => {
			const { native, calls } = context({ exists: (path) => !path.endsWith("Icons.xcassets") });
			const result = await native.build(
				app({ requires: [{ path: "Artwork/Icons.xcassets", hint: "Copy it from the design folder." }] }),
				RUN
			);
			expect(result.status).toBe("fail");
			expect(result.message).toBe(
				"Artwork/Icons.xcassets is missing: Copy it from the design folder.; nothing was started"
			);
			expect(calls.stream).toEqual([]);
			const bare = await context({ exists: () => false }).native.build(app({ requires: [{ path: "A" }] }), RUN);
			expect(bare.message).toBe("A is missing; nothing was started");
		});

		it("looks for a required file inside the app's folder", async () => {
			const exists = vi.fn(() => true);
			await context({ exists }).native.build(app({ requires: [{ path: "Artwork/Icons.xcassets" }] }), RUN);
			expect(exists).toHaveBeenCalledWith("/repo/apps/ios/Artwork/Icons.xcassets");
		});

		it("fails with the field's name when the app's config is wrong", async () => {
			const { native, calls } = context();
			const result = await native.build(app({ scheme: "" }), RUN);
			expect(result.status).toBe("fail");
			expect(result.message).toMatch(/apps\[ios\]\.apple\.scheme/);
			expect(calls.stream).toEqual([]);
		});

		it("skips with the reason off a Mac", async () => {
			const { native, calls } = context({ platform: "linux" });
			const result = await native.build(app(), RUN);
			expect(result).toEqual({
				status: "skip",
				message: "building an Apple app needs a Mac with Xcode (this is linux)",
				commands: [],
			});
			expect(calls.stream).toEqual([]);
		});

		it("lets a programming error through instead of calling it a config error", async () => {
			const { native } = context();
			const broken = {
				name: "ios",
				dir: "/x",
				repoRoot: "/x",
				get options(): never {
					throw new TypeError("boom");
				},
			};
			await expect(native.build(broken as unknown as NativeApp, RUN)).rejects.toThrow("boom");
		});
	});

	describe("dry run", () => {
		it("prints the commands and runs nothing, also off a Mac", async () => {
			const { native, calls } = context({ platform: "linux" });
			const result = await native.build(app({ generate: ["xcodegen", "generate"] }), { dryRun: true });
			expect(result.status).toBe("ok");
			expect(result.message).toBe("would build ios (scheme Example)");
			expect(result.commands).toHaveLength(2);
			expect(calls.stream).toEqual([]);
			expect(calls.capture).toEqual([]);
		});

		it("still stops on a required file that is missing", async () => {
			const { native } = context({ exists: () => false });
			const result = await native.build(app({ requires: [{ path: "A" }] }), { dryRun: true });
			expect(result.status).toBe("fail");
		});

		it("names a placeholder for the simulator of a test, since it asks simctl nothing", async () => {
			const { native, calls } = context();
			const result = await native.test(app(), { dryRun: true });
			expect(result.commands[0]).toContain("'platform=iOS Simulator,name=<an available simulator>'");
			expect(calls.capture).toEqual([]);
		});
	});

	describe("test", () => {
		it("asks simctl which simulator to use and tests on it", async () => {
			const { native, calls } = context();
			const result = await native.test(app(), RUN);
			expect(calls.capture).toEqual([
				{ program: "xcrun", args: ["simctl", "list", "devices", "available", "--json"] },
			]);
			expect(calls.stream[0]!.args.slice(0, 1)).toEqual(["test"]);
			expect(calls.stream[0]!.args).toContain("platform=iOS Simulator,name=iPhone 17");
			expect(result.message).toBe("tested ios (scheme Example)");
		});

		it("asks simctl nothing when the config names a simulator, and nothing on macOS", async () => {
			const named = context();
			await named.native.test(app({ simulator: "iPhone 16" }), RUN);
			expect(named.calls.capture).toEqual([]);
			const mac = context();
			await mac.native.test(app({ platform: "macos" }), RUN);
			expect(mac.calls.capture).toEqual([]);
			expect(mac.calls.stream[0]!.args).toContain("platform=macOS");
		});

		it("fails and says what to do when no simulator is available", async () => {
			const { native, calls } = context({ capture: { stdout: JSON.stringify({ devices: {} }) } });
			const result = await native.test(app({ platform: "tvos" }), RUN);
			expect(result.status).toBe("fail");
			expect(result.message).toMatch(/no tvos simulator is available; install one in Xcode or set `simulator`/);
			expect(calls.stream).toEqual([]);
		});

		it("fails with simctl's own failure when it cannot list the simulators", async () => {
			const { native } = context({ capture: { code: 1, stdout: "" } });
			const result = await native.test(app(), RUN);
			expect(result).toMatchObject({ status: "fail", message: "xcrun simctl exited with code 1" });
		});
	});
});

describe("AppleNative devices and checks", () => {
	it("lists the physical devices and checks the apps through the same machine", async () => {
		const machine = fakeMachine({
			capture: (program) => (program === "xcodebuild" ? { stdout: "Xcode 26.2\n" } : undefined),
		});
		const native = new AppleNative(machine.ctx);
		expect((await native.listDevices()).map((device) => device.name)).toContain("Example iPhone");
		const rows = await native.check([app()]);
		expect(rows[0]).toMatchObject({ id: "xcode", status: "ok", detail: "Xcode 26.2" });
	});
});
