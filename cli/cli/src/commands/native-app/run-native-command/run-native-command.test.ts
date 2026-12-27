import { stripVTControlCharacters } from "node:util";

import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../../config/index.js";
import type { Native, NativeDevice, NativeInstallOptions, NativeResult } from "../../../plugin/index.js";
import { fakeLoader } from "../../migrate/migrate.testing.js";
import { runNativeCommand } from "./run-native-command.js";
import type { RunNativeCommandInput } from "./run-native-command.type.js";

type Raw = Parameters<typeof resolveConfig>[0];

const loaded = (over: Record<string, unknown> = {}): LoadedConfig => ({
	resolved: resolveConfig({
		name: "demo",
		org: "acme",
		providers: { native: "apple" },
		apps: [
			{ name: "ios", path: "apps/ios", kind: "apple", apple: { scheme: "Example" } },
			{ name: "web", path: "apps/web", kind: "next" },
		],
		...over,
	} as Raw),
	filepath: "/repo/holocron.config.ts",
});

const OK: NativeResult = { status: "ok", message: "installed ios on Example iPhone", commands: ["xcodebuild build"] };

function native(outcome: NativeResult | Error = OK) {
	const make = () =>
		vi.fn(async (_app: unknown, _options: unknown) => {
			if (outcome instanceof Error) throw outcome;
			return outcome;
		});
	const install = make();
	const open = make();
	return { key: "native", providerName: "apple", install, open } as unknown as Native & {
		install: typeof install;
		open: typeof open;
	};
}

async function run(
	provider: Native | undefined,
	over: Partial<RunNativeCommandInput> & { failures?: Record<string, string> } = {}
) {
	const { failures, ...rest } = over;
	const lines: string[] = [];
	const report = await runNativeCommand({
		verb: "install",
		app: "ios",
		register: false,
		yes: false,
		cwd: "/repo",
		terminal: true,
		context: { repoRoot: "/repo" },
		load: async () => loaded(),
		loader: fakeLoader(provider ? { native: provider } : {}, failures),
		print: (line) => lines.push(stripVTControlCharacters(line)),
		...rest,
	});
	return { report, text: lines.join("\n") };
}

const optionsOf = (provider: ReturnType<typeof native>): NativeInstallOptions =>
	provider.install.mock.calls[0]![1] as NativeInstallOptions;

describe("runNativeCommand install", () => {
	it("tells the provider the app, the device and the flags, and prints what it did", async () => {
		const provider = native();
		const { report, text } = await run(provider, { device: "iphone", register: true, yes: true });
		expect(report).toEqual({ status: "ok" });
		expect(provider.install.mock.calls[0]![0]).toEqual({
			name: "ios",
			dir: "/repo/apps/ios",
			repoRoot: "/repo",
			options: { scheme: "Example" },
		});
		expect(optionsOf(provider)).toMatchObject({ dryRun: false, register: true, device: "iphone" });
		expect(text).toContain("Holocron install ios");
		expect(text).toContain("$ xcodebuild build");
		expect(text).toContain("installed ios on Example iPhone");
	});

	it("goes ahead on --yes without asking, and asks on a terminal without it", async () => {
		const ask = vi.fn(async () => true);
		const yes = native();
		await run(yes, { yes: true, ask });
		expect(await optionsOf(yes).confirm("sure?")).toBe(true);
		const asked = native();
		await run(asked, { ask });
		expect(await optionsOf(asked).confirm("Install ios on Example iPhone?")).toBe(true);
		expect(ask).toHaveBeenCalledWith("Install ios on Example iPhone?");
		const declined = native();
		await run(declined, { ask: async () => false });
		expect(await optionsOf(declined).confirm("sure?")).toBe(false);
	});

	it("refuses, before it reads the config or loads a provider, without a terminal and without --yes", async () => {
		const load = vi.fn(async () => loaded());
		const { report, text } = await run(native(), { terminal: false, load });
		expect(report).toEqual({ status: "fail" });
		expect(text).toContain("pass --yes to go ahead (or --dry-run to see what would run)");
		expect(load).not.toHaveBeenCalled();
	});

	it("goes ahead without a terminal when --yes is given, and never asks", async () => {
		const provider = native();
		const ask = vi.fn(async () => true);
		const { report } = await run(provider, { terminal: false, yes: true, ask });
		expect(report.status).toBe("ok");
		expect(await optionsOf(provider).confirm("x")).toBe(true);
		expect(ask).not.toHaveBeenCalled();
		expect(optionsOf(provider).choose).toBeUndefined();
	});

	it("needs neither --yes nor a terminal for a dry run", async () => {
		const provider = native();
		const { report, text } = await run(provider, { terminal: false, context: { repoRoot: "/repo", dryRun: true } });
		expect(report.status).toBe("ok");
		expect(optionsOf(provider).dryRun).toBe(true);
		expect(text).toContain("(dry-run)");
	});

	it("lets a person pick among several devices only on a terminal", async () => {
		const provider = native();
		const device: NativeDevice = { id: "a", name: "Example iPad", kind: "ipad", connected: true };
		const pick = vi.fn(async () => device);
		await run(provider, { pick, yes: true });
		expect(await optionsOf(provider).choose?.([device])).toBe(device);
	});

	it("reports a skip as a skip and a failure as a failure", async () => {
		expect((await run(native({ status: "skip", message: "not confirmed", commands: [] }))).report.status).toBe(
			"skip"
		);
		expect((await run(native({ status: "fail", message: "no device found", commands: [] }))).report.status).toBe(
			"fail"
		);
	});

	it("reports a provider that throws as a failure", async () => {
		const { report, text } = await run(native(new Error("devicectl is gone")), { yes: true });
		expect(report.status).toBe("fail");
		expect(text).toContain("devicectl is gone");
	});

	it("lists the native apps when the name is not one, and says so when there is no native provider", async () => {
		const wrong = await run(native(), { app: "web" });
		expect(wrong.report.status).toBe("fail");
		expect(wrong.text).toContain('no app named "web" is built by the native provider (apps: ios)');
		const none = await run(native(), { app: "ios", load: async () => loaded({ providers: {} }) });
		expect(none.text).toContain("no `native` provider is configured");
		const empty = await run(native(), { app: "ios", load: async () => loaded({ apps: [] }) });
		expect(empty.text).toContain('no app named "ios" is built by the native provider');
		expect(empty.text).not.toContain("(apps:");
	});

	it("fails with the load failure when the provider is not available", async () => {
		const { report, text } = await run(undefined, { failures: { native: "cannot import" } });
		expect(report.status).toBe("fail");
		expect(text).toContain("the `native` provider is not available (cannot import)");
		expect((await run(undefined)).text).not.toContain("(cannot");
	});

	it("passes an invalid config on", async () => {
		await expect(
			run(native(), {
				load: async () => {
					throw new ConfigError("`apps[0].name` is used by another app");
				},
			})
		).rejects.toThrow("used by another app");
	});
});

describe("runNativeCommand open", () => {
	it("opens the app, asking first, and does not hand over a device or the register flag", async () => {
		const provider = native({ status: "ok", message: "opened ios in Xcode", commands: [] });
		const { report, text } = await run(provider, { verb: "open", yes: true });
		expect(report.status).toBe("ok");
		expect(provider.open).toHaveBeenCalledOnce();
		expect(provider.install).toHaveBeenCalledTimes(0);
		const options = provider.open.mock.calls[0]![1] as Record<string, unknown>;
		expect(options["device"]).toBeUndefined();
		expect(options["register"]).toBeUndefined();
		expect(text).toContain("Holocron open ios");
	});

	it("also needs --yes without a terminal", async () => {
		const { report, text } = await run(native(), { verb: "open", terminal: false });
		expect(report.status).toBe("fail");
		expect(text).toContain("this acts on your Xcode");
	});
});
