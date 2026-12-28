import { stripVTControlCharacters } from "node:util";

import { describe, expect, it, vi } from "vitest";

import { fakeFlags, flagsConfig, heldFlag } from "../../flags-target/flags.testing.js";
import { fakeLoader } from "../../migrate/migrate.testing.js";
import { runShowFlag } from "./run-show-flag.js";

async function run(flags: ReturnType<typeof fakeFlags> | undefined, app = "web", key = "new-checkout") {
	const lines: string[] = [];
	const report = await runShowFlag({
		loaded: flagsConfig(),
		context: { repoRoot: "/repo" },
		app,
		key,
		loader: fakeLoader(flags ? { flags } : {}),
		print: (line) => lines.push(stripVTControlCharacters(line)),
		logger: { info: vi.fn() } as never,
	});
	return { report, text: lines.join("\n") };
}

describe("runShowFlag", () => {
	it("shows the type, description, allowed values, each environment and whether it is declared", async () => {
		const { report, text } = await run(fakeFlags([heldFlag()]));
		expect(report.status).toBe("ok");
		expect(text).toContain("web/new-checkout  (boolean)");
		expect(text).toContain("description  The rebuilt checkout");
		expect(text).toContain("allowed      false, true");
		expect(text).toContain("production   false");
		expect(text).toContain("declared in the config: yes");
	});

	it("says a flag the config does not declare, with no description, and an archived one", async () => {
		const { text } = await run(
			fakeFlags([heldFlag({ key: "old", description: "", archived: true })]),
			"web",
			"old"
		);
		expect(text).toContain("(none)");
		expect(text).toContain("archived");
		expect(text).toContain("declared in the config: no");
	});

	it("fails on an unknown app or flag, and on an unreadable provider", async () => {
		expect((await run(fakeFlags([]), "nope")).report.status).toBe("fail");
		const missing = await run(fakeFlags([]));
		expect(missing.report.status).toBe("fail");
		expect(missing.text).toContain("has no flag new-checkout");
		const broken = await run(fakeFlags([], { listFlags: vi.fn(async () => Promise.reject(new Error("503"))) }));
		expect(broken.text).toContain("could not read the flag: 503");
	});

	it("skips when the provider did not load", async () => {
		expect((await run(undefined)).report.status).toBe("skip");
	});
});
