import { stripVTControlCharacters } from "node:util";

import { describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../../config/index.js";
import type { Flags, ProviderFlag } from "../../../plugin/index.js";
import { fakeLoader } from "../../migrate/migrate.testing.js";
import { runSyncFlags } from "./run-sync-flags.js";

type Raw = Parameters<typeof resolveConfig>[0];

const initial = { production: false, preview: true, development: true };
const loaded = (over: Record<string, unknown> = {}): LoadedConfig => ({
	resolved: resolveConfig({
		name: "demo",
		providers: { flags: "vercel" },
		apps: [
			{
				name: "web",
				path: "apps/web",
				flags: [{ key: "new-checkout", type: "boolean", description: "The rebuilt checkout", initial }],
			},
			{ name: "docs", path: "apps/docs" },
		],
		...over,
	} as Raw),
	filepath: "/repo/holocron.config.ts",
});

const held = (over: Partial<ProviderFlag> = {}): ProviderFlag => ({
	key: "new-checkout",
	type: "boolean",
	values: [false, true],
	description: "The rebuilt checkout",
	current: { production: true, preview: false, development: false },
	archived: false,
	...over,
});

function provider(flags: ProviderFlag[], over: Partial<Record<keyof Flags, unknown>> = {}) {
	return {
		key: "flags",
		providerName: "vercel",
		environments: () => ["production", "preview", "development"],
		listFlags: vi.fn(async () => flags),
		createFlag: vi.fn(async () => held()),
		updateDefinition: vi.fn(async () => held()),
		setValue: vi.fn(),
		...over,
	} as unknown as Flags &
		Record<"createFlag" | "updateDefinition" | "setValue" | "listFlags", ReturnType<typeof vi.fn>>;
}

async function run(
	flags: ReturnType<typeof provider> | undefined,
	over: { config?: LoadedConfig; dryRun?: boolean; failures?: Record<string, string> } = {}
) {
	const lines: string[] = [];
	const report = await runSyncFlags({
		loaded: over.config ?? loaded(),
		context: { repoRoot: "/repo", dryRun: over.dryRun === true },
		loader: fakeLoader(flags ? { flags } : {}, over.failures),
		print: (line) => lines.push(stripVTControlCharacters(line)),
		logger: { info: vi.fn() } as never,
	});
	return { report, text: lines.join("\n") };
}

describe("runSyncFlags", () => {
	it("makes a flag the provider lacks, with its starting values", async () => {
		const flags = provider([]);
		const { report, text } = await run(flags);
		expect(flags.createFlag).toHaveBeenCalledWith("web", expect.objectContaining({ key: "new-checkout", initial }));
		expect(report.status).toBe("ok");
		expect(text).toContain("web/new-checkout");
		expect(text).toContain("made it with its starting values");
	});

	it("changes nothing when a flag is in step, even though its current values differ from `initial`", async () => {
		const flags = provider([held()]);
		const { report, text } = await run(flags);
		expect(flags.createFlag).not.toHaveBeenCalled();
		expect(flags.updateDefinition).not.toHaveBeenCalled();
		expect(flags.setValue).not.toHaveBeenCalled();
		expect(report.summary).toEqual({ ok: 1, fail: 0, skip: 0 });
		expect(text).toContain("current values are left as they are");
	});

	it("is safe to run twice: the second run finds the flag it just made and does nothing", async () => {
		const flags = provider([]);
		await run(flags);
		flags.listFlags.mockResolvedValue([held()]);
		flags.createFlag.mockClear();
		await run(flags);
		expect(flags.createFlag).not.toHaveBeenCalled();
	});

	it("updates a description, and nothing carries a value", async () => {
		const flags = provider([held({ description: "old words" })]);
		const { text } = await run(flags);
		expect(flags.updateDefinition).toHaveBeenCalledWith("web", "new-checkout", {
			description: "The rebuilt checkout",
		});
		expect(text).toContain("changed: description");
	});

	it("reports a flag the config does not declare and leaves it", async () => {
		const flags = provider([held(), held({ key: "old-banner" })]);
		const { report, text } = await run(flags);
		expect(text).toContain("web/old-banner");
		expect(text).toContain("left as it is");
		expect(report.summary).toEqual({ ok: 1, fail: 0, skip: 1 });
		expect(flags.updateDefinition).not.toHaveBeenCalled();
	});

	it("on a dry run prints what it would do and calls no method that writes", async () => {
		const flags = provider([held({ description: "old" })]);
		flags.listFlags.mockResolvedValueOnce([held({ description: "old" })]);
		const created = await run(provider([]), { dryRun: true });
		expect(created.text).toContain("would make it with its starting values");
		const updated = await run(flags, { dryRun: true });
		expect(updated.text).toContain("would change: description");
		expect(flags.updateDefinition).not.toHaveBeenCalled();
	});

	it("fails on a row that cannot be applied and goes on with the others", async () => {
		const config = loaded({
			apps: [
				{
					name: "web",
					path: "w",
					flags: [
						{ key: "a", type: "boolean", initial },
						{ key: "b", type: "boolean", initial },
					],
				},
			],
		});
		const flags = provider([], {
			createFlag: vi.fn(async (_app: string, flag: { key: string }) => {
				if (flag.key === "a") throw new Error("403 forbidden");
				return held();
			}),
		});
		const { report, text } = await run(flags, { config });
		expect(report.summary).toEqual({ ok: 1, fail: 1, skip: 0 });
		expect(text).toContain("403 forbidden");
	});

	it("fails the flag the provider holds as another type, and changes nothing", async () => {
		const flags = provider([held({ type: "string", values: ["a"] })]);
		const { report, text } = await run(flags);
		expect(report.summary).toEqual({ ok: 0, fail: 1, skip: 0 });
		expect(text).toContain("new-checkout");
		expect(flags.createFlag).not.toHaveBeenCalled();
		expect(flags.updateDefinition).not.toHaveBeenCalled();
		expect(flags.setValue).not.toHaveBeenCalled();
	});

	it("fails the app when its flags cannot be read", async () => {
		const flags = provider([], { listFlags: vi.fn(async () => Promise.reject(new Error("401"))) });
		const { report, text } = await run(flags);
		expect(report.status).toBe("fail");
		expect(text).toContain("could not read the flags");
	});

	it("skips with the reason when there is no provider, no app with flags, or the provider did not load", async () => {
		const none = await run(undefined, { config: loaded({ providers: {} }) });
		expect(none.report.status).toBe("skip");
		expect(none.text).toContain("no `flags` provider is configured");
		const noApps = await run(provider([]), { config: loaded({ apps: [{ name: "web", path: "w" }] }) });
		expect(noApps.text).toContain("no app declares `flags`");
		const broken = await run(undefined, { failures: { flags: "bad token" } });
		expect(broken.text).toContain("failed to load: bad token");
		const missing = await run(undefined);
		expect(missing.text).toContain("did not load");
	});
});
