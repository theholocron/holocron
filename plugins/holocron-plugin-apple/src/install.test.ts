import type { NativeApp, NativeDevice, NativeInstallOptions } from "@theholocron/cli";
import { describe, expect, it, vi } from "vitest";

import { AppleNative } from "./capabilities/native.js";
import { fakeMachine, type MachineOptions } from "./machine.testing.js";

const BLOCK = { platform: "ios", project: "Example.xcodeproj", scheme: "Example", bundleId: "com.example.app" };

const app = (options: Record<string, unknown> = {}): NativeApp => ({
	name: "ios",
	dir: "/repo/apps/ios",
	repoRoot: "/repo",
	options: { ...BLOCK, ...options },
});

const yes = async () => true;

function setup(over: MachineOptions = {}) {
	const machine = fakeMachine(over);
	return { ...machine, native: new AppleNative(machine.ctx) };
}

const options = (over: Partial<NativeInstallOptions> = {}): NativeInstallOptions => ({
	dryRun: false,
	register: false,
	confirm: yes,
	device: "iphone",
	...over,
});

/** Every program and argument the capability ran, for the rules about what it must never run. */
const everything = (calls: ReturnType<typeof fakeMachine>["calls"]) =>
	[...calls.stream, ...calls.capture].flatMap((call) => [call.program, ...call.args]);

describe("install on a device", () => {
	it("names the device, asks, builds signed for it, installs over the copy and opens the app", async () => {
		const { native, calls } = setup();
		const lines: string[] = [];
		const confirm = vi.fn(yes);
		const result = await native.install(app(), options({ confirm, onOutput: (line) => lines.push(line) }));
		expect(result).toMatchObject({ status: "ok", message: "installed ios on Example iPhone" });
		expect(lines[0]).toBe("Device: Example iPhone");
		expect(confirm).toHaveBeenCalledWith(
			"Install ios on Example iPhone? It goes over the copy that is there; nothing is uninstalled."
		);
		const [build, install, launch] = calls.stream;
		expect(build).toMatchObject({ program: "xcodebuild", cwd: "/repo/apps/ios" });
		expect(build!.args).toContain("id=00000000-0000-4000-8000-0000000000a1");
		expect(build!.args).toContain("-allowProvisioningUpdates");
		expect(build!.args).not.toContain("-allowProvisioningDeviceRegistration");
		expect(build!.args).not.toContain("CODE_SIGNING_ALLOWED=NO");
		expect(install).toMatchObject({
			program: "xcrun",
			args: [
				"devicectl",
				"device",
				"install",
				"app",
				"--device",
				"00000000-0000-4000-8000-0000000000a1",
				"/cache/dd/Build/Products/Debug-iphoneos/Example.app",
			],
		});
		expect(launch!.args.slice(0, 4)).toEqual(["devicectl", "device", "process", "launch"]);
		expect(launch!.args.at(-1)).toBe("com.example.app");
		expect(result.commands).toHaveLength(3);
	});

	it("never uninstalls anything, in any call it makes", async () => {
		const { native, calls } = setup();
		await native.install(app(), options());
		await native.install(app(), options({ register: true }));
		await native.install(app({ platform: "macos" }), options());
		expect(everything(calls).some((word) => /uninstall|--remove|rm$/.test(word))).toBe(false);
	});

	it("does not build or touch anything when the person says no", async () => {
		const { native, calls } = setup();
		const result = await native.install(app(), options({ confirm: async () => false }));
		expect(result).toMatchObject({ status: "skip", message: "not confirmed; nothing was changed" });
		expect(calls.stream).toEqual([]);
	});

	it("leaves the installed app alone when the build fails halfway", async () => {
		const { native, calls } = setup({ streams: [{ code: 65 }] });
		const result = await native.install(app(), options());
		expect(result).toMatchObject({
			status: "fail",
			message: "xcodebuild exited with code 65; the installed app was not touched",
		});
		expect(calls.stream.map((call) => call.program)).toEqual(["xcodebuild"]);
	});

	it("says why a device the account does not know cannot be signed for, and names --register", async () => {
		const { native } = setup({
			streams: [{ code: 70 }],
			output: ["error: Your team has no devices from which to generate a provisioning profile."],
		});
		const result = await native.install(app(), options());
		expect(result.status).toBe("fail");
		expect(result.message).toContain("is not registered with the account");
		expect(result.message).toContain("--register");
		expect(result.message).toContain("one of the account's yearly device places");
	});

	it("passes the registration flag to Xcode only with --register, and then does not name it again", async () => {
		const { native, calls } = setup({
			streams: [{ code: 70 }],
			output: ["error: Your team has no devices from which to generate a provisioning profile."],
		});
		const result = await native.install(app(), options({ register: true }));
		expect(calls.stream[0]!.args).toContain("-allowProvisioningDeviceRegistration");
		expect(result.message).toBe("xcodebuild exited with code 70; the installed app was not touched");
	});

	it("keeps going when the device is locked: the app is installed, and the message says to unlock it", async () => {
		const { native } = setup({ streams: [{ code: 0 }, { code: 0 }, { code: 1 }] });
		const result = await native.install(app(), options());
		expect(result.status).toBe("ok");
		expect(result.message).toBe("installed ios on Example iPhone. Unlock it and open the app.");
	});

	it("says the copy on the device is as it was when the install fails", async () => {
		const { native, calls } = setup({ streams: [{ code: 0 }, { code: 1 }] });
		const result = await native.install(app(), options());
		expect(result).toMatchObject({
			status: "fail",
			message: "devicectl install exited with code 1; the copy on the device is as it was",
		});
		expect(calls.stream).toHaveLength(2);
	});

	it("fails without installing when it cannot find the app it built", async () => {
		const { native, calls } = setup({
			capture: (_program, args) => (args.includes("-showBuildSettings") ? { stdout: "[]" } : undefined),
		});
		const result = await native.install(app(), options());
		expect(result.status).toBe("fail");
		expect(result.message).toMatch(/could not find the app that was made/);
		expect(calls.stream).toHaveLength(1);
	});

	it("runs the generate command first, and stops when it fails", async () => {
		const ok = setup();
		await ok.native.install(app({ generate: ["xcodegen", "generate"] }), options());
		expect(ok.calls.stream.map((call) => call.program)).toEqual(["xcodegen", "xcodebuild", "xcrun", "xcrun"]);
		const broken = setup({ streams: [{ code: 3 }] });
		const result = await broken.native.install(app({ generate: ["xcodegen", "generate"] }), options());
		expect(result).toMatchObject({ status: "fail", message: "xcodegen exited with code 3" });
		expect(broken.calls.stream).toHaveLength(1);
	});

	describe("choosing the device", () => {
		it("fails and lists the candidates when several fit and no one can be asked", async () => {
			const { native, calls } = setup();
			const result = await native.install(app(), options({ device: "ipad" }));
			expect(result.status).toBe("fail");
			expect(result.message).toBe(
				"several devices fit: Example iPad Pro (ipad), Example iPad mini (ipad). Name one with --device (a kind, a name or an id) or set HOLOCRON_APPLE_DEVICE"
			);
			expect(calls.stream).toEqual([]);
		});

		it("asks a person on a terminal, and installs on the one they pick", async () => {
			const { native, calls } = setup();
			const choose = vi.fn(async (devices: readonly NativeDevice[]) => devices[1]);
			const result = await native.install(app(), options({ device: "ipad", choose }));
			expect(choose).toHaveBeenCalledOnce();
			expect(result.message).toBe("installed ios on Example iPad mini");
			expect(calls.stream[0]!.args).toContain("id=00000000-0000-4000-8000-0000000000a3");
		});

		it("changes nothing when the person picks none", async () => {
			const { native, calls } = setup();
			const result = await native.install(app(), options({ device: "ipad", choose: async () => undefined }));
			expect(result.message).toMatch(/^no device was chosen; nothing was changed\. Candidates: /);
			expect(calls.stream).toEqual([]);
		});

		it("uses HOLOCRON_APPLE_DEVICE when --device is not given, and --device wins over it", async () => {
			const fromEnv = setup({ env: { APPLE_DEVICE: "example ipad pro" } });
			const { device: _device, ...rest } = options();
			await fromEnv.native.install(app(), rest);
			expect(fromEnv.calls.stream[0]!.args).toContain("id=00000000-0000-4000-8000-0000000000a2");
			const both = setup({ env: { APPLE_DEVICE: "example ipad pro" } });
			await both.native.install(app(), options({ device: "iphone" }));
			expect(both.calls.stream[0]!.args).toContain("id=00000000-0000-4000-8000-0000000000a1");
		});

		it("says what to check when no device is connected", async () => {
			const { native, calls } = setup({ devices: JSON.stringify({ result: { devices: [] } }) });
			const result = await native.install(app(), options());
			expect(result.message).toMatch(/^no device found\. Check that it is plugged in, unlocked/);
			expect(calls.stream).toEqual([]);
		});

		it("says a named device that is not connected is not", async () => {
			const { native } = setup();
			const result = await native.install(app(), options({ device: "spare iphone" }));
			expect(result.message).toMatch(/^Spare iPhone \(iphone\) is not connected\./);
		});
	});

	describe("dry run and off a Mac", () => {
		it("prints the commands and runs and asks nothing", async () => {
			const { native, calls } = setup();
			const confirm = vi.fn(yes);
			const result = await native.install(app(), options({ dryRun: true, confirm }));
			expect(result.status).toBe("ok");
			expect(result.message).toBe("would install ios on Example iPhone");
			expect(result.commands[1]).toContain("<the built app>");
			expect(calls.stream).toEqual([]);
			expect(confirm).not.toHaveBeenCalled();
		});

		it("prints placeholders for the device on a machine that has none to ask", async () => {
			const { native } = setup({ platform: "linux" });
			const result = await native.install(app(), options({ dryRun: true }));
			expect(result.status).toBe("ok");
			expect(result.commands[0]).toContain("id=<device>");
		});

		it("is skipped, with the reason, off a Mac", async () => {
			const { native, calls } = setup({ platform: "linux" });
			const result = await native.install(app(), options());
			expect(result).toMatchObject({
				status: "skip",
				message: "installing an Apple app needs a Mac with Xcode (this is linux)",
			});
			expect(calls.stream).toEqual([]);
		});
	});
});

describe("install on this Mac", () => {
	const mac = () => app({ platform: "macos" });
	const NEW = "/Applications/.Example.app.holocron-new";
	const OLD = "/Applications/.Example.app.holocron-old";
	const FINAL = "/Applications/Example.app";

	it("copies beside the old app, moves the old one aside, renames the new one in and removes the old one last", async () => {
		const { native, calls, files } = setup();
		const result = await native.install(mac(), options());
		expect(result).toMatchObject({ status: "ok", message: "installed ios in /Applications" });
		expect(calls.stream[0]!.args).toContain("platform=macOS");
		expect(calls.stream[1]).toMatchObject({
			program: "ditto",
			args: ["/cache/dd/Build/Products/Debug-iphoneos/Example.app", NEW],
		});
		expect(files).toEqual([`remove ${NEW}`, `rename ${FINAL} ${OLD}`, `rename ${NEW} ${FINAL}`, `remove ${OLD}`]);
	});

	it("moves nothing aside the first time, when there is no old copy", async () => {
		const { native, files } = setup({ exists: (path) => path !== FINAL });
		const result = await native.install(mac(), options());
		expect(result.status).toBe("ok");
		expect(files).toEqual([`remove ${NEW}`, `rename ${NEW} ${FINAL}`]);
	});

	it("never deletes the old copy before the new one is complete: a failed copy leaves it alone", async () => {
		const { native, files } = setup({ streams: [{ code: 0 }, { code: 1 }] });
		const result = await native.install(mac(), options());
		expect(result).toMatchObject({
			status: "fail",
			message: "ditto exited with code 1; the installed app was not touched",
		});
		expect(files).toEqual([`remove ${NEW}`, `remove ${NEW}`]);
		expect(files.some((line) => line.includes(FINAL) || line.includes(OLD))).toBe(false);
	});

	it("puts the old copy back when the new one cannot be renamed into place", async () => {
		let moved = false;
		const machine = setup({
			exists: (path) => (path === FINAL ? !moved : true),
			renameFails: (from) => {
				if (from === FINAL) moved = true;
				return from === NEW;
			},
		});
		const result = await machine.native.install(mac(), options());
		expect(result.status).toBe("fail");
		expect(result.message).toMatch(
			/could not put the new copy in place \(operation not permitted\); the old copy is as it was/
		);
		expect(machine.files).toContain(`rename ${FINAL} ${OLD}`);
		expect(machine.files).toContain(`rename ${OLD} ${FINAL}`);
		expect(machine.files).not.toContain(`remove ${OLD}`);
	});

	it("still reports the failure when the old copy cannot be put back either", async () => {
		let moved = false;
		const machine = setup({
			exists: (path) => (path === FINAL ? !moved : true),
			renameFails: (from) => {
				if (from === FINAL) moved = true;
				return from !== FINAL;
			},
		});
		const result = await machine.native.install(mac(), options());
		expect(result.status).toBe("fail");
		expect(result.message).toMatch(/could not put the new copy in place/);
	});

	it("does not build when the person says no", async () => {
		const { native, calls } = setup();
		const result = await native.install(mac(), options({ confirm: async () => false }));
		expect(result.status).toBe("skip");
		expect(calls.stream).toEqual([]);
	});

	it("leaves the installed app alone when the build fails or the product cannot be found", async () => {
		const failed = setup({ streams: [{ code: 65 }] });
		expect((await failed.native.install(mac(), options())).message).toBe(
			"xcodebuild exited with code 65; the installed app was not touched"
		);
		const lost = setup({ capture: (_p, args) => (args.includes("-showBuildSettings") ? { code: 1 } : undefined) });
		expect((await lost.native.install(mac(), options())).message).toMatch(/could not find the app that was made/);
		expect(failed.files).toEqual([]);
		expect(lost.files).toEqual([]);
	});

	it("runs the generate command first and stops when it fails", async () => {
		const broken = setup({ streams: [{ code: 2 }] });
		const result = await broken.native.install(
			app({ platform: "macos", generate: ["xcodegen", "generate"] }),
			options()
		);
		expect(result.message).toBe("xcodegen exited with code 2");
		expect(broken.files).toEqual([]);
	});

	it("prints the commands on a dry run and touches nothing", async () => {
		const { native, calls, files } = setup();
		const result = await native.install(mac(), options({ dryRun: true }));
		expect(result.message).toBe("would install ios in /Applications");
		expect(result.commands.at(-1)).toContain("ditto");
		expect(calls.stream).toEqual([]);
		expect(files).toEqual([]);
	});
});

describe("open", () => {
	const confirm = vi.fn(yes);

	it("asks, makes the project and opens it in Xcode", async () => {
		const { native, calls } = setup();
		const result = await native.open(app({ generate: ["xcodegen", "generate"] }), { dryRun: false, confirm });
		expect(confirm).toHaveBeenCalledWith("Open ios in Xcode?");
		expect(result).toMatchObject({ status: "ok", message: "opened ios in Xcode" });
		expect(calls.stream.map((call) => [call.program, ...call.args])).toEqual([
			["xcodegen", "generate"],
			["open", "-a", "Xcode", "/repo/apps/ios/Example.xcodeproj"],
		]);
	});

	it("opens nothing when the person says no, and prints the commands on a dry run", async () => {
		const no = setup();
		expect((await no.native.open(app(), { dryRun: false, confirm: async () => false })).status).toBe("skip");
		expect(no.calls.stream).toEqual([]);
		const dry = setup({ platform: "linux" });
		const result = await dry.native.open(app(), { dryRun: true, confirm });
		expect(result).toMatchObject({ status: "ok", message: "would open ios in Xcode" });
		expect(dry.calls.stream).toEqual([]);
	});

	it("reports a project that will not generate and an Xcode that will not open", async () => {
		const generate = setup({ streams: [{ code: 2 }] });
		expect(
			(await generate.native.open(app({ generate: ["xcodegen", "generate"] }), { dryRun: false, confirm }))
				.message
		).toBe("xcodegen exited with code 2");
		const open = setup({ streams: [{ code: 1 }] });
		expect((await open.native.open(app(), { dryRun: false, confirm })).message).toBe("open exited with code 1");
	});

	it("is skipped off a Mac", async () => {
		const { native } = setup({ platform: "linux" });
		const result = await native.open(app(), { dryRun: false, confirm });
		expect(result.message).toBe("opening an Apple app in Xcode needs a Mac with Xcode (this is linux)");
	});
});

describe("install and open with output, and the rarer failures", () => {
	it("passes the output of every step on to the caller", async () => {
		const lines: string[] = [];
		const onOutput = (line: string) => lines.push(line);
		const device = setup();
		await device.native.install(app({ generate: ["xcodegen", "generate"] }), options({ onOutput }));
		expect(lines).toContain("xcodegen says hello");
		expect(lines).toContain("xcodebuild says hello");
		expect(lines.filter((line) => line === "xcrun says hello")).toHaveLength(2);
		const mac = setup();
		const macLines: string[] = [];
		await mac.native.install(app({ platform: "macos" }), options({ onOutput: (line) => macLines.push(line) }));
		expect(macLines).toContain("ditto says hello");
		const opened = setup();
		const openLines: string[] = [];
		await opened.native.open(app(), { dryRun: false, confirm: yes, onOutput: (line) => openLines.push(line) });
		expect(openLines).toEqual(["open says hello"]);
	});

	it("fails without installing when xcodebuild cannot say what it built, on a device too", async () => {
		const { native, calls } = setup({
			capture: (_program, args) => (args.includes("-showBuildSettings") ? { code: 1 } : undefined),
		});
		const result = await native.install(app(), options());
		expect(result.message).toMatch(/could not find the app that was made/);
		expect(calls.stream).toHaveLength(1);
	});

	it("prints the generate command on a dry run for a Mac app", async () => {
		const { native } = setup();
		const result = await native.install(
			app({ platform: "macos", generate: ["xcodegen", "generate"] }),
			options({ dryRun: true })
		);
		expect(result.commands[0]).toBe("xcodegen generate");
	});

	it("does not put the old copy back when it is still in place, and reports a failure that is only text", async () => {
		const machine = setup();
		machine.ctx.files.rename = async () => {
			throw "denied";
		};
		const result = await machine.native.install(app({ platform: "macos" }), options());
		expect(result.status).toBe("fail");
		expect(result.message).toContain("could not put the new copy in place (denied); the old copy is as it was");
	});
});

describe("a long build output", () => {
	it("keeps only the end of it to explain a failure, and still names the registration flag when the end says so", async () => {
		const noise = Array.from({ length: 80 }, (_, i) => `compiling file ${i}`);
		const { native } = setup({
			streams: [{ code: 70 }],
			output: [...noise, "error: Your team has no devices from which to generate a provisioning profile."],
		});
		const result = await native.install(app(), options());
		expect(result.message).toContain("--register");
	});
});
