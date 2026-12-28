import { stripVTControlCharacters } from "node:util";

import { NonInteractiveError } from "@theholocron/kyber/ui";
import { describe, expect, it, vi } from "vitest";

import { fakeFlags, flagsConfig, heldFlag } from "../../flags-target/flags.testing.js";
import { fakeLoader } from "../../migrate/migrate.testing.js";
import { runUpdateFlag } from "./run-update-flag.js";
import type { RunUpdateFlagInput } from "./run-update-flag.type.js";

async function run(flags: ReturnType<typeof fakeFlags> | undefined, over: Partial<RunUpdateFlagInput> = {}) {
	const lines: string[] = [];
	const report = await runUpdateFlag({
		loaded: flagsConfig(),
		context: { repoRoot: "/repo", dryRun: false },
		app: "web",
		key: "new-checkout",
		environment: "preview",
		value: "false",
		yes: true,
		loader: fakeLoader(flags ? { flags } : {}),
		print: (line) => lines.push(stripVTControlCharacters(line)),
		logger: { info: vi.fn() } as never,
		...over,
	});
	return { report, text: lines.join("\n") };
}

describe("runUpdateFlag", () => {
	it("shows old and new and sets a non-production environment with --yes, asking nothing", async () => {
		const flags = fakeFlags([heldFlag()]);
		const confirm = vi.fn(async () => true);
		const { report, text } = await run(flags, { confirm });
		expect(report.status).toBe("ok");
		expect(text).toContain("old  true");
		expect(text).toContain("new  false");
		expect(confirm).not.toHaveBeenCalled();
		expect(flags.setValue).toHaveBeenCalledWith("web", "new-checkout", "preview", false);
	});

	it("asks for a non-production environment without --yes, and writes nothing on a no", async () => {
		const flags = fakeFlags([heldFlag()]);
		const confirm = vi.fn(async () => false);
		const { report } = await run(flags, { yes: false, confirm });
		expect(confirm).toHaveBeenCalledWith(expect.stringContaining("in preview from true to false"));
		expect(report.status).toBe("cancelled");
		expect(flags.setValue).not.toHaveBeenCalled();
	});

	it("always asks for production, even with --yes, naming it in capitals", async () => {
		const flags = fakeFlags([heldFlag()]);
		const confirm = vi.fn(async () => true);
		const { report } = await run(flags, { environment: "production", value: "true", yes: true, confirm });
		expect(confirm).toHaveBeenCalledWith(expect.stringContaining("in PRODUCTION from false to true"));
		expect(report.status).toBe("ok");
		expect(flags.setValue).toHaveBeenCalledWith("web", "new-checkout", "production", true);
	});

	it("refuses production with no terminal even with --yes, and a non-production one with neither", async () => {
		const flags = fakeFlags([heldFlag()]);
		const prod = await run(flags, { environment: "production", value: "true", yes: true }).catch((e: unknown) => e);
		expect(prod).toBeInstanceOf(NonInteractiveError);
		expect((prod as Error).message).toContain("--yes does not skip it");
		const other = await run(flags, { yes: false }).catch((e: unknown) => e);
		expect(other).toBeInstanceOf(NonInteractiveError);
		expect(flags.setValue).not.toHaveBeenCalled();
	});

	it("changes nothing when the environment already serves the value, and on a dry run", async () => {
		const flags = fakeFlags([heldFlag()]);
		expect((await run(flags, { value: "true" })).report.status).toBe("unchanged");
		const dry = await run(flags, { context: { repoRoot: "/repo", dryRun: true } });
		expect(dry.report.status).toBe("dry-run");
		expect(dry.text).toContain("dry run; nothing written");
		expect(flags.setValue).not.toHaveBeenCalled();
	});

	it("treats an environment whose value cannot be named as a change", async () => {
		const flags = fakeFlags([heldFlag({ current: {} })]);
		const { report, text } = await run(flags);
		expect(report.status).toBe("ok");
		expect(text).toContain("old  (not set)");
	});

	it.each([
		["an unknown app", { app: "nope" }, /no app named nope/],
		["an unknown environment", { environment: "staging" }, /staging is not an environment/],
		["an unknown flag", { key: "other" }, /has no flag other/],
		["a value of the wrong type", { value: "maybe" }, /true or false/],
		["a value that is not allowed", { value: "true" }, /not one of the allowed values/],
	])("fails on %s", async (_name, over, pattern) => {
		const flags = fakeFlags([heldFlag({ values: [false] })]);
		const { report, text } = await run(flags, over as Partial<RunUpdateFlagInput>);
		expect(report.status).toBe("fail");
		expect(text).toMatch(pattern);
		expect(flags.setValue).not.toHaveBeenCalled();
	});

	it("fails on an archived flag, and when the provider refuses the write", async () => {
		const archived = fakeFlags([heldFlag({ archived: true })]);
		expect((await run(archived)).text).toContain("is archived");
		const refusing = fakeFlags([heldFlag()], {
			setValue: vi.fn(async () => Promise.reject(new Error("409 conflict"))),
		});
		const { report, text } = await run(refusing);
		expect(report.status).toBe("fail");
		expect(text).toContain("409 conflict");
	});

	it("skips when there is no provider", async () => {
		expect((await run(undefined)).report.status).toBe("skip");
	});
});
