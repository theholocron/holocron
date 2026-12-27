import { stripVTControlCharacters } from "node:util";

import { describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../config/index.js";
import type { Native, NativeCheck } from "../../plugin/index.js";
import { fakeLoader } from "../migrate/migrate.testing.js";
import { runDoctorNative } from "./doctor-native.js";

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

const provider = (check: () => Promise<NativeCheck[]>): Native =>
	({ key: "native", providerName: "apple", check: vi.fn(check) }) as unknown as Native;

async function run(
	native: Native | undefined,
	over: { config?: LoadedConfig; failures?: Record<string, string> } = {}
) {
	const lines: string[] = [];
	const report = await runDoctorNative({
		loaded: over.config ?? loaded(),
		context: { repoRoot: "/repo" },
		loader: fakeLoader(native ? { native } : {}, over.failures),
		print: (line) => lines.push(stripVTControlCharacters(line)),
		logger: { info: vi.fn() } as never,
	});
	return { report, text: lines.join("\n") };
}

describe("runDoctorNative", () => {
	it("asks the provider about the apps it builds, and only those, and prints a row for each answer", async () => {
		const native = provider(async () => [
			{ id: "xcode", status: "ok", detail: "Xcode 26.2" },
			{
				id: "license",
				status: "fail",
				detail: "the Xcode license is not accepted",
				problems: ["Run sudo xcodebuild -license"],
			},
		]);
		const { report, text } = await run(native);
		expect(native.check).toHaveBeenCalledWith([
			{ name: "ios", dir: "/repo/apps/ios", repoRoot: "/repo", options: { scheme: "Example" } },
		]);
		expect(report.status).toBe("fail");
		expect(report.summary).toEqual({ ok: 1, fail: 1, skip: 0 });
		expect(text).toContain("Xcode 26.2");
		expect(text).toContain("Run sudo xcodebuild -license");
	});

	it("passes when every row does, and is a skip, with the reason, when nothing could be checked", async () => {
		const ok = await run(provider(async () => [{ id: "xcode", status: "ok", detail: "Xcode 26.2" }]));
		expect(ok.report.status).toBe("ok");
		const off = await run(
			provider(async () => [{ id: "xcode", status: "skip", detail: "Xcode only runs on a Mac" }])
		);
		expect(off.report).toMatchObject({ status: "skip", reason: "Xcode only runs on a Mac" });
	});

	it("is a skip when the repository has no native provider or no app of it", async () => {
		const none = await run(undefined, { config: loaded({ providers: {} }) });
		expect(none.report).toMatchObject({
			status: "skip",
			reason: "no `native` provider is configured in holocron.config.ts",
		});
		const noApps = await run(undefined, {
			config: loaded({ apps: [{ name: "web", path: "apps/web", kind: "next" }] }),
		});
		expect(noApps.report.reason).toBe("no app of the `native` provider is declared in `apps`");
	});

	it("is a skip when the provider does not load, naming why when it is known", async () => {
		const failed = await run(undefined, { failures: { native: "cannot import" } });
		expect(failed.report.status).toBe("skip");
		expect(failed.report.reason).toContain("failed to load: cannot import");
		const unknown = await run(undefined);
		expect(unknown.report.reason).toBe("the `native` provider did not load");
	});

	it("is a skip, not a crash, when the provider's check throws", async () => {
		const { report } = await run(
			provider(async () => {
				throw new Error("xcodebuild vanished");
			})
		);
		expect(report).toMatchObject({ status: "skip" });
		expect(report.reason).toContain("could not check: xcodebuild vanished");
	});
});

describe("runDoctorNative with the default logger", () => {
	it("logs through the command's own logger when none is given", async () => {
		const report = await runDoctorNative({
			loaded: loaded({ providers: {} }),
			context: { repoRoot: "/repo" },
			print: () => {},
		});
		expect(report.status).toBe("skip");
	});
});
