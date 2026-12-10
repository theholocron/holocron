import { NonInteractiveError } from "@theholocron/kyber/ui";
import { describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import type { Ci, CiVariable, PluginLoader } from "../../../plugin/index.js";
import { runUpdateCi } from "./run-update-ci.js";
import type { RunUpdateCiInput } from "./run-update-ci.type.js";

const loaded = (mode?: string): LoadedConfig =>
	({ resolved: { ci: mode === undefined ? {} : { circleci: { mode } }, providers: {} } }) as unknown as LoadedConfig;

const REQUEST = {
	method: "POST",
	url: "https://circleci.com/api/v2/project/circleci/o/p/envvar",
	headers: { "Circle-Token": "<HOLOCRON_CIRCLECI_TOKEN: not shown>" },
	body: { name: "HOLOCRON_CIRCLECI_BACKUP", value: "on" },
};

function fakeCi(variable?: CiVariable, over: Partial<Ci> = {}) {
	const getVariable = vi.fn(async () => variable);
	const setVariable = vi.fn(async () => undefined);
	const deleteVariable = vi.fn(async () => undefined);
	const describeVariableChange = vi.fn(() => REQUEST);
	const ci = { getVariable, setVariable, deleteVariable, describeVariableChange, ...over } as unknown as Ci;
	return { ci, getVariable, setVariable, deleteVariable, describeVariableChange };
}

function run(over: Partial<RunUpdateCiInput> & { ci?: Ci | Error } = {}) {
	const lines: string[] = [];
	const { ci = fakeCi().ci, ...rest } = over;
	const loadNamedCapability = vi.fn(async () => {
		if (ci instanceof Error) throw ci;
		return ci;
	});
	const loader = { load: vi.fn(async () => undefined), loadNamedCapability } as unknown as PluginLoader;
	return {
		lines,
		loadNamedCapability,
		go: () =>
			runUpdateCi({
				loaded: loaded("side-by-side"),
				context: { repoRoot: "/repo", dryRun: false },
				provider: "circleci",
				loader,
				print: (line) => void lines.push(line),
				interactive: true,
				...rest,
			}),
	};
}

const on = { name: "HOLOCRON_CIRCLECI_BACKUP", maskedValue: "xxxxon" };

describe("runUpdateCi: what it refuses", () => {
	it.each([[{}], [{ backup: "on" as const, status: true }]])("needs exactly one of the flags (%o)", async (flags) => {
		const { go, loadNamedCapability } = run(flags);
		const report = await go();
		expect(report).toMatchObject({ status: "fail", rows: [expect.objectContaining({ id: "flags" })] });
		expect(loadNamedCapability).not.toHaveBeenCalled();
	});

	it.each([undefined, "fallback", "primary"])("does not turn on a backup the config has not (%s)", async (mode) => {
		const fake = fakeCi();
		const report = await run({ backup: "on", yes: true, loaded: loaded(mode), ci: fake.ci }).go();
		expect(report.rows[0]).toMatchObject({ id: "config", status: "fail" });
		expect(fake.setVariable).not.toHaveBeenCalled();
	});

	it("turns it off and reads it whatever the config says", async () => {
		expect((await run({ backup: "off", yes: true, loaded: loaded() }).go()).status).toBe("ok");
		expect((await run({ status: true, loaded: loaded() }).go()).status).toBe("ok");
	});

	it("reports a plugin that does not load", async () => {
		const report = await run({ status: true, ci: new Error("no such package") }).go();
		expect(report.rows[0]?.detail).toMatch(/circleci plugin could not be loaded.*no such package/);
	});

	it("reports a provider that cannot change variables", async () => {
		const report = await run({ status: true, ci: { key: "ci" } as unknown as Ci }).go();
		expect(report.rows[0]?.detail).toMatch(/cannot read and change/);
	});
});

describe("runUpdateCi: --status", () => {
	it.each([
		[undefined, /^off: HOLOCRON_CIRCLECI_BACKUP is not set/],
		[on, /^on: .*xxxxon/],
		[{ name: "HOLOCRON_CIRCLECI_BACKUP", maskedValue: "xxxx" }, /^on: /],
		[{ name: "HOLOCRON_CIRCLECI_BACKUP", maskedValue: "xxxxff" }, /^off: .*other than on/],
	])("reads %o and writes nothing", async (variable, detail) => {
		const fake = fakeCi(variable);
		const { go, lines } = run({ status: true, ci: fake.ci, context: { repoRoot: "/repo", dryRun: true } });
		const report = await go();
		expect(report.rows[0]?.detail).toMatch(detail);
		expect(fake.setVariable).not.toHaveBeenCalled();
		expect(fake.deleteVariable).not.toHaveBeenCalled();
		expect(lines.join("\n")).not.toContain("dry-run");
	});

	it("reports a read that fails", async () => {
		const fake = fakeCi(undefined, {
			getVariable: async () => {
				throw new Error("401");
			},
		});
		expect((await run({ status: true, ci: fake.ci }).go()).rows[0]).toMatchObject({ status: "fail" });
	});
});

describe("runUpdateCi: changing the switch", () => {
	it.each([
		["on" as const, "set HOLOCRON_CIRCLECI_BACKUP to on", "on"],
		["off" as const, "delete HOLOCRON_CIRCLECI_BACKUP", undefined],
	])("--dry-run --backup %s prints the request and calls nothing else", async (backup, change, value) => {
		const fake = fakeCi();
		const { go, lines } = run({ backup, ci: fake.ci, context: { repoRoot: "/repo", dryRun: true } });
		const report = await go();
		expect(fake.describeVariableChange).toHaveBeenCalledWith("HOLOCRON_CIRCLECI_BACKUP", value);
		expect(report.rows[0]).toMatchObject({ status: "skip", detail: expect.stringContaining(change) });
		expect(lines).toContain("Would send:");
		expect(fake.getVariable).not.toHaveBeenCalled();
		expect(fake.setVariable).not.toHaveBeenCalled();
		expect(fake.deleteVariable).not.toHaveBeenCalled();
	});

	it("needs --yes without a terminal", async () => {
		const fake = fakeCi();
		await expect(run({ backup: "on", interactive: false, ci: fake.ci }).go()).rejects.toThrow(NonInteractiveError);
		expect(fake.setVariable).not.toHaveBeenCalled();
	});

	it("changes nothing when the answer is no", async () => {
		const fake = fakeCi();
		const confirm = vi.fn(async () => false);
		const report = await run({ backup: "on", confirm, ci: fake.ci }).go();
		expect(confirm).toHaveBeenCalledWith(expect.stringContaining("backup run on"));
		expect(report.rows[0]).toMatchObject({ status: "skip" });
		expect(fake.setVariable).not.toHaveBeenCalled();
	});

	it("sets the variable after a yes", async () => {
		const fake = fakeCi();
		const report = await run({ backup: "on", confirm: async () => true, ci: fake.ci }).go();
		expect(fake.setVariable).toHaveBeenCalledWith("HOLOCRON_CIRCLECI_BACKUP", "on");
		expect(report).toMatchObject({ status: "ok" });
	});

	it("deletes the variable to turn it off", async () => {
		const fake = fakeCi(on);
		const report = await run({ backup: "off", yes: true, interactive: false, ci: fake.ci }).go();
		expect(fake.deleteVariable).toHaveBeenCalledWith("HOLOCRON_CIRCLECI_BACKUP");
		expect(report.rows[0]?.detail).toMatch(/^off: /);
	});

	it("deletes nothing when it is already off", async () => {
		const fake = fakeCi();
		const report = await run({ backup: "off", yes: true, ci: fake.ci }).go();
		expect(report.rows[0]?.detail).toMatch(/^already off/);
		expect(fake.deleteVariable).not.toHaveBeenCalled();
	});

	it("reports a write that fails", async () => {
		const fake = fakeCi(undefined, {
			setVariable: async () => {
				throw new Error("403");
			},
		});
		const report = await run({ backup: "on", yes: true, ci: fake.ci }).go();
		expect(report).toMatchObject({ status: "fail" });
		expect(report.rows[0]?.detail).toMatch(/403/);
	});
});
