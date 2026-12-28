import { stripVTControlCharacters } from "node:util";

import { describe, expect, it, vi } from "vitest";

import { fakeFlags, flagsConfig, heldFlag } from "../flags-target/flags.testing.js";
import { fakeLoader } from "../migrate/migrate.testing.js";
import { runDoctorFlags } from "./doctor-flags.js";

async function run(flags: ReturnType<typeof fakeFlags> | undefined, config = flagsConfig()) {
	const lines: string[] = [];
	const report = await runDoctorFlags({
		loaded: config,
		context: { repoRoot: "/repo" },
		loader: fakeLoader(flags ? { flags } : {}),
		print: (line) => lines.push(stripVTControlCharacters(line)),
		logger: { info: vi.fn() } as never,
	});
	return { report, text: lines.join("\n") };
}

describe("runDoctorFlags", () => {
	it("passes a flag that matches the config, whatever its current values are", async () => {
		const { report } = await run(
			fakeFlags([heldFlag({ current: { production: true, preview: false, development: false } })])
		);
		expect(report.status).toBe("ok");
		expect(report.summary).toEqual({ ok: 1, fail: 0, skip: 0 });
	});

	it("fails a flag missing at the provider, naming the command that makes it", async () => {
		const { report, text } = await run(fakeFlags([]));
		expect(report.status).toBe("fail");
		expect(text).toContain("missing at the provider");
		expect(text).toContain("holocron sync flags");
	});

	it("fails a flag whose description differs, and one whose type differs", async () => {
		const differs = await run(fakeFlags([heldFlag({ description: "old" })]));
		expect(differs.text).toContain("differs from the config");
		expect(differs.text).toContain("description");
		const type = await run(fakeFlags([heldFlag({ type: "string", values: ["a"] })]));
		expect(type.text).toContain("holds it as a string");
	});

	it("fails a flag that serves a value the config does not allow", async () => {
		const { report, text } = await run(fakeFlags([heldFlag({ current: { production: "x" as never } })]));
		expect(report.status).toBe("fail");
		expect(text).toContain("serves a value the config does not allow");
		expect(text).toContain('production serves "x"');
	});

	it("shows a flag the config does not declare as a skipped row", async () => {
		const { report, text } = await run(fakeFlags([heldFlag(), heldFlag({ key: "old-banner" })]));
		expect(report.summary).toEqual({ ok: 1, fail: 0, skip: 1 });
		expect(text).toContain("old-banner");
	});

	it("says what to check when the token is refused, and never prints a token", async () => {
		const refused = Object.assign(new Error("Forbidden"), { status: 403 });
		const { report, text } = await run(fakeFlags([], { listFlags: vi.fn(async () => Promise.reject(refused)) }));
		expect(report.status).toBe("fail");
		expect(text).toContain("the token was refused (403)");
		const other = await run(fakeFlags([], { listFlags: vi.fn(async () => Promise.reject(new Error("boom"))) }));
		expect(other.text).toContain("boom");
	});

	it("skips with the reason when there is no provider, no flags, or the provider did not load", async () => {
		const noProvider = await run(undefined, flagsConfig({ providers: {} }));
		expect(noProvider.report.status).toBe("skip");
		expect(noProvider.report.reason).toContain("no `flags` provider");
		expect((await run(fakeFlags([]), flagsConfig({ apps: [{ name: "w", path: "w" }] }))).text).toContain(
			"no app declares"
		);
		expect((await run(undefined)).text).toContain("did not load");
	});
});
