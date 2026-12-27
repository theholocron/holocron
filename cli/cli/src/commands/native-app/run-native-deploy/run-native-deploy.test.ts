import { stripVTControlCharacters } from "node:util";

import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../../config/index.js";
import type { Native, NativeReleaseOptions, NativeResult } from "../../../plugin/index.js";
import { fakeLoader } from "../../migrate/migrate.testing.js";
import { runNativeDeploy } from "./run-native-deploy.js";
import type { RunNativeDeployInput } from "./run-native-deploy.type.js";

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

const OK: NativeResult = { status: "ok", message: "uploaded build 42", commands: ["xcodebuild archive"] };

function native(outcome: NativeResult | Error = OK, withRelease = true) {
	const release = vi.fn(async (_app: unknown, _target: unknown, _options: unknown) => {
		if (outcome instanceof Error) throw outcome;
		return outcome;
	});
	return { key: "native", providerName: "apple", ...(withRelease ? { release } : {}) } as unknown as Native & {
		release: typeof release;
	};
}

async function run(
	provider: Native | undefined,
	over: Partial<RunNativeDeployInput> & { failures?: Record<string, string> } = {}
) {
	const { failures, ...rest } = over;
	const lines: string[] = [];
	const report = await runNativeDeploy({
		app: "ios",
		env: ["preview"],
		allowDirty: false,
		cwd: "/repo",
		context: { repoRoot: "/repo" },
		load: async () => loaded(),
		loader: fakeLoader(provider ? { native: provider } : {}, failures),
		print: (line) => lines.push(stripVTControlCharacters(line)),
		...rest,
	});
	return { report, text: lines.join("\n") };
}

describe("runNativeDeploy", () => {
	it("releases to TestFlight for preview and to the App Store's draft for production", async () => {
		const preview = native();
		const first = await run(preview, { env: ["preview"], allowDirty: true });
		expect(first.report).toEqual({ handled: true, status: "ok" });
		expect(preview.release.mock.calls[0]![0]).toMatchObject({ name: "ios", dir: "/repo/apps/ios" });
		expect(preview.release.mock.calls[0]![1]).toBe("preview");
		expect(preview.release.mock.calls[0]![2] as NativeReleaseOptions).toMatchObject({
			dryRun: false,
			allowDirty: true,
		});
		expect(first.text).toContain("Holocron deploy ios");
		expect(first.text).toContain("uploaded build 42");
		const production = native();
		await run(production, { env: ["prod"] });
		expect(production.release.mock.calls[0]![1]).toBe("production");
	});

	it("passes --dry-run on", async () => {
		const provider = native();
		const { text } = await run(provider, { context: { repoRoot: "/repo", dryRun: true } });
		expect((provider.release.mock.calls[0]![2] as NativeReleaseOptions).dryRun).toBe(true);
		expect(text).toContain("(dry-run)");
	});

	it("reports a skip as a skip, a failure as a failure and a provider that throws as a failure", async () => {
		expect((await run(native({ status: "skip", message: "no Mac", commands: [] }))).report).toEqual({
			handled: true,
			status: "skip",
		});
		expect((await run(native({ status: "fail", message: "dirty", commands: [] }))).report.handled).toBe(true);
		const thrown = await run(native(new Error("401 from Apple")));
		expect(thrown.report).toEqual({ handled: true, status: "fail" });
		expect(thrown.text).toContain("401 from Apple");
	});

	it("needs one environment, named: none, both and an unknown one are refused before the provider is loaded", async () => {
		const provider = native();
		const none = await run(provider, { env: undefined });
		expect(none.report).toEqual({ handled: true, status: "fail" });
		expect(none.text).toContain("pass --env production or --env preview");
		const both = await run(provider, { env: ["preview", "production"] });
		expect(both.text).toContain("name one environment at a time");
		const unknown = await run(provider, { env: ["staging-ish"] });
		expect(unknown.text).toContain("unknown --env");
		expect(provider.release).not.toHaveBeenCalled();
	});

	it("is not a native deploy for another kind, an unknown word, no name, no native provider or no config", async () => {
		expect((await run(native(), { app: "web" })).report).toEqual({ handled: false });
		expect((await run(native(), { app: "feature-branch" })).report).toEqual({ handled: false });
		expect((await run(native(), { app: undefined })).report).toEqual({ handled: false });
		expect((await run(native(), { load: async () => loaded({ providers: {} }) })).report).toEqual({
			handled: false,
		});
		const none = await run(native(), {
			load: async () => {
				throw new Error("no config");
			},
		});
		expect(none.report).toEqual({ handled: false });
		expect(none.text).toBe("");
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

	it("fails when the provider is not available or cannot release", async () => {
		const missing = await run(undefined, { failures: { native: "cannot import" } });
		expect(missing.text).toContain("the `native` provider is not available (cannot import)");
		expect((await run(undefined)).text).not.toContain("(cannot");
		const cannot = await run(native(OK, false));
		expect(cannot.report).toEqual({ handled: true, status: "fail" });
		expect(cannot.text).toContain("cannot release an app");
	});
});
