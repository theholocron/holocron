import { describe, expect, it, vi } from "vitest";

import { ProviderApiError } from "../../../plugin/index.js";
import { circleciLoaded, circleciLoader } from "../../read-dynamic-config/read-dynamic-config.testing.js";
import { dynamicConfigStep } from "./dynamic-config-step.js";

const STEP = "CircleCI dynamic configuration (advanced.setup_workflows)";

function step(on: boolean | Error, dryRun = false, enable = vi.fn(async () => {})) {
	const loaded = circleciLoaded("side-by-side");
	const getDynamicConfig = async () => {
		if (on instanceof Error) throw on;
		return on;
	};
	const { loader } = circleciLoader(loaded, { getDynamicConfig, enableDynamicConfig: enable });
	return { enable, rows: dynamicConfigStep(loaded.resolved, loader, dryRun) };
}

describe("dynamicConfigStep", () => {
	it("has no step for a config with no setup workflow", async () => {
		const loaded = circleciLoaded("fallback");
		const { loader, importer } = circleciLoader(loaded, {});
		expect(await dynamicConfigStep(loaded.resolved, loader, false)).toEqual([]);
		expect(importer).not.toHaveBeenCalled();
	});

	it("writes nothing when the setting is already on", async () => {
		const made = step(true);
		expect(await made.rows).toEqual([{ capability: "ci", step: STEP, status: "ok", message: "already on" }]);
		expect(made.enable).not.toHaveBeenCalled();
	});

	it("turns it on when it is off", async () => {
		const made = step(false);
		expect(await made.rows).toEqual([{ capability: "ci", step: STEP, status: "ok", message: "turned on" }]);
		expect(made.enable).toHaveBeenCalledOnce();
	});

	it("does not write in a dry run", async () => {
		const made = step(false, true);
		expect(await made.rows).toEqual([{ capability: "ci", step: STEP, status: "dry-run" }]);
		expect(made.enable).not.toHaveBeenCalled();
	});

	it("skips with the reason when the setting cannot be read", async () => {
		expect(await step(new Error("no CircleCI token")).rows).toEqual([
			{ capability: "ci", step: STEP, status: "skip", message: "no CircleCI token" },
		]);
	});

	it("reports a refused write as a failed step", async () => {
		const enable = vi.fn(async () => {
			throw new ProviderApiError("CircleCI PATCH → 403", 403, "Permission denied");
		});
		const [row] = await step(false, false, enable).rows;
		expect(row).toMatchObject({ status: "fail" });
		expect(row?.message).toContain("403");
	});
});
