import { describe, expect, it, vi } from "vitest";

import { readDynamicConfig } from "./read-dynamic-config.js";
import { circleciLoaded, circleciLoader } from "./read-dynamic-config.testing.js";

function read(ci: Record<string, unknown> | undefined, mode: "side-by-side" | "fallback" | "primary" | undefined) {
	const loaded = circleciLoaded(mode);
	const made = circleciLoader(loaded, ci);
	const loadLoader = vi.fn(async () => made.loader);
	return { ...made, loadLoader, result: readDynamicConfig(loaded.resolved, loadLoader) };
}

describe("readDynamicConfig", () => {
	it.each([undefined, "fallback", "primary"] as const)("loads and asks nothing in mode %s", async (mode) => {
		const getDynamicConfig = vi.fn();
		const made = read({ getDynamicConfig, enableDynamicConfig: vi.fn() }, mode);
		expect(await made.result).toBeUndefined();
		expect(made.loadLoader).not.toHaveBeenCalled();
		expect(made.importer).not.toHaveBeenCalled();
		expect(getDynamicConfig).not.toHaveBeenCalled();
	});

	it("says on, and writes nothing", async () => {
		const enableDynamicConfig = vi.fn();
		const made = read({ getDynamicConfig: async () => true, enableDynamicConfig }, "side-by-side");
		expect(await made.result).toEqual({ state: "on" });
		expect(enableDynamicConfig).not.toHaveBeenCalled();
	});

	it("says off, with the call that turns it on", async () => {
		const enableDynamicConfig = vi.fn(async () => {});
		const made = read({ getDynamicConfig: async () => false, enableDynamicConfig }, "side-by-side");
		const result = (await made.result) as { state: "off"; enable: () => Promise<void> };
		expect(result.state).toBe("off");
		expect(enableDynamicConfig).not.toHaveBeenCalled();
		await result.enable();
		expect(enableDynamicConfig).toHaveBeenCalledOnce();
	});

	it.each([undefined, "circleci-token"])("gives the plugin only a CircleCI --token: %s", async (own) => {
		const loaded = circleciLoaded("side-by-side");
		const ci = { getDynamicConfig: async () => true, enableDynamicConfig: vi.fn() };
		const { loader, createPlugin } = circleciLoader(loaded, ci, { cliToken: "a-github-token" });
		await readDynamicConfig(loaded.resolved, async () => loader, own);
		expect(createPlugin.mock.calls[0]![0].cliToken).toBe(own);
	});

	it("is unknown when the plugin cannot be loaded", async () => {
		const result = await read(undefined, "side-by-side").result;
		expect(result?.state).toBe("unknown");
		expect((result as { reason: string }).reason).toContain("holocron-plugin-circleci");
	});

	it.each([
		["neither method", {}],
		["no write", { getDynamicConfig: async () => true }],
	])("is unknown for a plugin with %s", async (_what, ci) => {
		expect(await read(ci, "side-by-side").result).toEqual({
			state: "unknown",
			reason: "this version of the CircleCI plugin cannot read the setting",
		});
	});

	it("is unknown with the reason when the read throws (no token, no project)", async () => {
		const getDynamicConfig = async () => {
			throw new Error("no CircleCI token");
		};
		const made = read({ getDynamicConfig, enableDynamicConfig: vi.fn() }, "side-by-side");
		expect(await made.result).toEqual({ state: "unknown", reason: "no CircleCI token" });
	});
});
