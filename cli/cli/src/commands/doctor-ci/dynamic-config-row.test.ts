import { fakeLogger } from "@theholocron/observability/testing";
import { describe, expect, it, vi } from "vitest";

import { circleciLoaded, circleciLoader } from "../read-dynamic-config/read-dynamic-config.testing.js";
import { runDoctorCi } from "./doctor-ci.js";

async function doctor(on: boolean | Error, mode: "side-by-side" | "fallback" = "side-by-side") {
	const loaded = circleciLoaded(mode);
	const enableDynamicConfig = vi.fn();
	const getDynamicConfig = vi.fn(async () => {
		if (on instanceof Error) throw on;
		return on;
	});
	const { loader } = circleciLoader(loaded, { getDynamicConfig, enableDynamicConfig });
	const report = await runDoctorCi({
		loaded,
		context: { repoRoot: "/repo" },
		loader,
		logger: fakeLogger(),
		print: () => {},
		io: { workflows: () => [] },
	});
	const row = report.rows.find((r) => r.id === "dynamic-config");
	return { report, row, getDynamicConfig, enableDynamicConfig };
}

describe("doctor ci: dynamic configuration", () => {
	it("passes when the setting is on", async () => {
		const { row, report } = await doctor(true);
		expect(row).toMatchObject({ status: "ok" });
		expect(report.status).toBe("ok");
	});

	it("fails when it is off, and changes nothing", async () => {
		const { row, report, enableDynamicConfig } = await doctor(false);
		expect(row).toMatchObject({ status: "fail", detail: "advanced.setup_workflows is false" });
		expect(report.status).toBe("fail");
		expect(enableDynamicConfig).not.toHaveBeenCalled();
	});

	it("skips with the reason when it cannot be read, and the run still passes", async () => {
		const { row, report } = await doctor(new Error("no CircleCI token"));
		expect(row).toMatchObject({ status: "skip", detail: "no CircleCI token" });
		expect(report.status).toBe("ok");
	});

	it("has no row and makes no call for a static config", async () => {
		const { row, getDynamicConfig } = await doctor(false, "fallback");
		expect(row).toBeUndefined();
		expect(getDynamicConfig).not.toHaveBeenCalled();
	});
});
