import { describe, expect, it, vi } from "vitest";

import type { PluginLoader } from "../../../plugin/index.js";
import { readTemplatesToken } from "./read-templates-token.js";
import type { ReadTemplatesTokenInput } from "./read-templates-token.type.js";

function input(
	entries: Array<{ name: string; value: string }> | Error,
	extra: Partial<ReadTemplatesTokenInput> = {},
	vault: Record<string, unknown> | undefined = undefined
) {
	const read = vi.fn(async () => {
		if (entries instanceof Error) throw entries;
		return entries;
	});
	const made = vault ?? { readEnvironmentEntries: read };
	const loader = { load: vi.fn(async () => {}), has: () => true, get: () => made } as unknown as PluginLoader;
	return {
		read,
		loader,
		args: {
			cwd: "/r",
			loaded: { resolved: {}, filepath: "x" },
			tokens: {},
			env: {},
			ci: false,
			resolveEnvironment: async () => "theholocron/holocron - ci",
			makeLoader: () => loader,
			...extra,
		} as ReadTemplatesTokenInput,
	};
}

describe("readTemplatesToken", () => {
	it("reads HOLOCRON_TEMPLATES_TOKEN from the ci Environment", async () => {
		const { args, read } = input([{ name: "HOLOCRON_TEMPLATES_TOKEN", value: "ghp_x" }]);
		expect(await readTemplatesToken(args)).toEqual({ token: "ghp_x" });
		expect(read).toHaveBeenCalledWith("theholocron/holocron - ci");
	});
	it("reads nothing when a --token was given, in CI, or when the vault is not asked", async () => {
		const given = input([], { tokens: { cliToken: "t" } });
		expect(await readTemplatesToken(given.args)).toEqual({});
		const named = input([], { tokens: { cliTokens: { github: "t" } } });
		expect(await readTemplatesToken(named.args)).toEqual({});
		const ci = input([], { ci: true });
		expect(await readTemplatesToken(ci.args)).toEqual({});
		expect(given.read).not.toHaveBeenCalled();
		expect(ci.read).not.toHaveBeenCalled();
	});
	it("uses the process environment's copy without reading the vault", async () => {
		const { args, read } = input([], { env: { HOLOCRON_TEMPLATES_TOKEN: "from-env" } });
		expect(await readTemplatesToken(args)).toEqual({ token: "from-env" });
		expect(read).not.toHaveBeenCalled();
	});
	it("gives a note when no vault provider is configured at all", async () => {
		const { args } = input([]);
		const none = { load: async () => {}, has: () => false } as unknown as PluginLoader;
		const result = await readTemplatesToken({ ...args, makeLoader: () => none });
		expect(result).toMatchObject({ note: expect.stringContaining("no vault") });
	});

	it("gives a note, never a failure, when the entry is absent, the vault cannot list or the read throws", async () => {
		expect(await readTemplatesToken(input([{ name: "OTHER", value: "x" }]).args)).toEqual({
			note: "theholocron/holocron - ci holds no HOLOCRON_TEMPLATES_TOKEN",
		});
		expect(await readTemplatesToken(input([], {}, {}).args)).toMatchObject({
			note: expect.stringContaining("no vault"),
		});
		const bad = await readTemplatesToken(input(new Error("not signed in")).args);
		expect(bad).toMatchObject({ note: expect.stringContaining("not signed in") });
		expect(JSON.stringify(bad)).not.toContain("ghp_");
	});
});
