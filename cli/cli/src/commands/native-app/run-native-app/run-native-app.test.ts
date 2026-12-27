import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";

import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../../config/index.js";
import type { Native, NativeResult } from "../../../plugin/index.js";
import { fakeLoader } from "../../migrate/migrate.testing.js";
import { runNativeApp } from "./run-native-app.js";
import type { RunNativeAppInput } from "./run-native-app.type.js";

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

function native(result: NativeResult | Error): Native {
	const run = vi.fn(async () => {
		if (result instanceof Error) throw result;
		return result;
	});
	return { key: "native", providerName: "apple", build: run, test: run } as unknown as Native;
}

const OK: NativeResult = { status: "ok", message: "built", commands: ["xcodebuild build -scheme Example"] };

async function run(
	provider: Native | undefined,
	over: Partial<RunNativeAppInput> & { failures?: Record<string, string> } = {}
) {
	const { failures, ...rest } = over;
	const lines: string[] = [];
	const report = await runNativeApp({
		task: "build",
		job: "ios",
		args: [],
		cwd: "/repo",
		context: { repoRoot: "/repo" },
		load: async () => loaded(),
		loader: fakeLoader(provider ? { native: provider } : {}, failures),
		print: (line) => lines.push(stripVTControlCharacters(line)),
		...rest,
	});
	return { report, text: lines.join("\n") };
}

describe("runNativeApp", () => {
	it("builds an app of the native provider, tells it the app and prints the commands that ran", async () => {
		const provider = native(OK);
		const { report, text } = await run(provider);
		expect(report).toEqual({ handled: true, status: "ok" });
		expect(provider.build).toHaveBeenCalledWith(
			{ name: "ios", dir: "/repo/apps/ios", repoRoot: "/repo", options: { scheme: "Example" } },
			expect.objectContaining({ dryRun: false })
		);
		expect(text).toContain("Holocron run build ios");
		expect(text).toContain("built");
		expect(text).toContain("$ xcodebuild build -scheme Example");
	});

	it("runs the tests for `test:unit` and for `test unit <app>`", async () => {
		const first = native(OK);
		await run(first, { task: "test:unit", job: "ios" });
		expect(first.test).toHaveBeenCalledTimes(1);
		const second = native(OK);
		await run(second, { task: "test", job: "unit", args: ["ios"] });
		expect(second.test).toHaveBeenCalledTimes(1);
		expect(second.build).toHaveBeenCalledTimes(1);
	});

	it("passes --dry-run on and says so in the heading", async () => {
		const provider = native(OK);
		const { text } = await run(provider, { context: { repoRoot: "/repo", dryRun: true } });
		expect(provider.build).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ dryRun: true }));
		expect(text).toContain("(dry-run)");
	});

	it("reports a skip as a skip, with the reason", async () => {
		const { report, text } = await run(native({ status: "skip", message: "needs a Mac with Xcode", commands: [] }));
		expect(report).toEqual({ handled: true, status: "skip" });
		expect(text).toContain("needs a Mac with Xcode");
	});

	it("reports a failed build as a failure", async () => {
		const { report } = await run(native({ status: "fail", message: "build failed", commands: [] }));
		expect(report).toEqual({ handled: true, status: "fail" });
	});

	it("reports a provider that throws as a failure", async () => {
		const { report, text } = await run(native(new Error("xcodebuild is gone")));
		expect(report).toEqual({ handled: true, status: "fail" });
		expect(text).toContain("xcodebuild is gone");
	});

	it("says what a native app can run when the task is not build or test", async () => {
		const { report, text } = await run(native(OK), { task: "lint", job: "ios" });
		expect(report).toEqual({ handled: true, status: "fail" });
		expect(text).toContain("runs `build` and `test:unit`, not `lint`");
		const second = await run(native(OK), { task: "test", job: "e2e", args: [] });
		expect(second.report).toEqual({ handled: false });
	});

	it("fails with the load failure when the provider is not available", async () => {
		const { report, text } = await run(undefined, { failures: { native: "cannot import" } });
		expect(report).toEqual({ handled: true, status: "fail" });
		expect(text).toContain("the `native` provider is not available (cannot import)");
		const bare = await run(undefined);
		expect(bare.text).toContain("is not available");
		expect(bare.text).not.toContain("(");
	});

	it("is not native for another kind, an unknown word, no job or no native provider", async () => {
		expect((await run(native(OK), { job: "web" })).report).toEqual({ handled: false });
		expect((await run(native(OK), { job: "ci-job" })).report).toEqual({ handled: false });
		expect((await run(native(OK), { job: undefined })).report).toEqual({ handled: false });
		expect((await run(native(OK), { load: async () => loaded({ providers: {} }) })).report).toEqual({
			handled: false,
		});
	});

	it("prints nothing and loads no provider when it is not native", async () => {
		const loader = fakeLoader({});
		const load = vi.spyOn(loader, "load");
		const { text } = await run(undefined, { job: "web", loader });
		expect(text).toBe("");
		expect(load).not.toHaveBeenCalled();
	});

	it("goes on as before when the config is missing or cannot be read, and reports a config that is wrong", async () => {
		const missing = await run(native(OK), {
			load: async () => {
				throw new Error("no config");
			},
		});
		expect(missing.report).toEqual({ handled: false });
		await expect(
			run(native(OK), {
				load: async () => {
					throw new ConfigError("`apps[0].name` is used by another app");
				},
			})
		).rejects.toThrow("used by another app");
	});

	it("reads the config from the folder with the real loader when none is injected", async () => {
		const empty = mkdtempSync(join(tmpdir(), "holocron-native-app-"));
		const report = await runNativeApp({
			task: "build",
			job: "ios",
			args: [],
			cwd: empty,
			context: { repoRoot: empty },
			print: () => undefined,
		});
		expect(report).toEqual({ handled: false });
	});
});
