import { stripVTControlCharacters } from "node:util";

import { describe, expect, it, vi } from "vitest";

import { fakeFlags, flagsConfig, heldFlag } from "../../flags-target/flags.testing.js";
import { fakeLoader } from "../../migrate/migrate.testing.js";
import { runListFlags } from "./run-list-flags.js";

async function run(
	flags: ReturnType<typeof fakeFlags> | undefined,
	over: { app?: string; config?: ReturnType<typeof flagsConfig> } = {}
) {
	const lines: string[] = [];
	const report = await runListFlags({
		loaded: over.config ?? flagsConfig(),
		context: { repoRoot: "/repo" },
		...(over.app ? { app: over.app } : {}),
		loader: fakeLoader(flags ? { flags } : {}),
		print: (line) => lines.push(stripVTControlCharacters(line)),
		logger: { info: vi.fn() } as never,
	});
	return { report, text: lines.join("\n") };
}

describe("runListFlags", () => {
	it("lists each flag of every app that declares flags with what each environment serves", async () => {
		const { report, text } = await run(fakeFlags([heldFlag(), heldFlag({ key: "gone", archived: true })]));
		expect(report.status).toBe("ok");
		expect(text).toContain("web");
		expect(text).toContain("new-checkout  (boolean)  production=false  preview=true  development=true");
		expect(text).not.toContain("gone");
		expect(text).not.toContain("docs");
	});

	it("says when an app has no flags, and when an environment's value cannot be named", async () => {
		expect((await run(fakeFlags([]))).text).toContain("no flags");
		const split = await run(fakeFlags([heldFlag({ current: {} })]));
		expect(split.text).toContain("production=(not set)");
	});

	it("lists one named app, declared flags or not", async () => {
		const flags = fakeFlags([heldFlag()]);
		await run(flags, { app: "docs" });
		expect(flags.listFlags).toHaveBeenCalledWith("docs");
	});

	it("fails on an unknown app, and on an app whose flags cannot be read, and goes on to the next", async () => {
		expect((await run(fakeFlags([]), { app: "nope" })).report.status).toBe("fail");
		const failing = fakeFlags([], { listFlags: vi.fn(async () => Promise.reject(new Error("401"))) });
		const { report, text } = await run(failing);
		expect(report.status).toBe("fail");
		expect(text).toContain("could not read the flags: 401");
	});

	it("skips with the reason when nothing declares flags or there is no provider", async () => {
		const none = await run(fakeFlags([]), { config: flagsConfig({ apps: [{ name: "web", path: "w" }] }) });
		expect(none.report).toMatchObject({ status: "skip", reason: "no app declares `flags`" });
		const noProvider = await run(undefined, { config: flagsConfig({ providers: {} }) });
		expect(noProvider.report.status).toBe("skip");
		expect(noProvider.text).toContain("no `flags` provider");
	});
});
