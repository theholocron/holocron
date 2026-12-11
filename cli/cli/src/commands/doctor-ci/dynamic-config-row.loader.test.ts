import { describe, expect, it, vi } from "vitest";

import { circleciLoaded } from "../read-dynamic-config/read-dynamic-config.testing.js";
import { dynamicConfigRow } from "./dynamic-config-row.js";

const load = vi.hoisted(() => vi.fn());
vi.mock("../../plugin/index.js", () => ({
	PluginLoader: class {
		load = load;
		loadNamedCapability = async () => ({ getDynamicConfig: async () => true, enableDynamicConfig: vi.fn() });
	},
}));

describe("dynamicConfigRow with no loader given", () => {
	it("makes one from the config and loads it", async () => {
		const rows = await dynamicConfigRow({ loaded: circleciLoaded("side-by-side"), context: { repoRoot: "/repo" } });
		expect(rows.map((row) => row.status)).toEqual(["ok"]);
		expect(load).toHaveBeenCalledOnce();
	});
});
