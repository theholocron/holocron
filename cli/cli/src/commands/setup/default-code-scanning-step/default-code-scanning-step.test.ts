import { describe, expect, it, vi } from "vitest";

import { ProviderApiError, type Source } from "../../../plugin/index.js";
import { defaultCodeScanningStep } from "./default-code-scanning-step.js";

function fake(reads: Array<boolean | undefined>, opts: { disable?: () => Promise<void> } = {}) {
	const queue = [...reads];
	const disable = vi.fn(opts.disable ?? (async () => undefined));
	const enable = vi.fn(async () => "run 1");
	const getSecurity = vi.fn(async () => {
		const next = queue.shift();
		return next === undefined ? {} : { codeScanningDefaultSetup: next };
	});
	const source = {
		disableDefaultCodeScanning: disable,
		enableCodeScanning: enable,
		getSecurity,
	} as unknown as Source;
	return { source, disable, enable, getSecurity };
}

describe("defaultCodeScanningStep", () => {
	it("turns the default setup off and reads it again", async () => {
		const { source, disable } = fake([true, false]);
		const step = await defaultCodeScanningStep(source, true, false);
		expect(disable).toHaveBeenCalledOnce();
		expect(step).toMatchObject({ step: "disableDefaultCodeScanning", status: "ok", message: "default setup off" });
	});

	it("leaves a default setup that is already off alone", async () => {
		const { source, disable } = fake([false]);
		const step = await defaultCodeScanningStep(source, true, false);
		expect(disable).not.toHaveBeenCalled();
		expect(step).toMatchObject({ status: "ok", message: "already off" });
	});

	it("fails when the default setup still reads on after the change", async () => {
		const { source } = fake([true, true]);
		const step = await defaultCodeScanningStep(source, true, false);
		expect(step.status).toBe("fail");
		expect(step.message).toMatch(/still reads on/);
	});

	it("goes by the change alone when the provider does not report the state", async () => {
		const { source, disable } = fake([undefined, undefined]);
		const step = await defaultCodeScanningStep(source, true, false);
		expect(disable).toHaveBeenCalledOnce();
		expect(step.status).toBe("ok");
	});

	it("skips on a plan refusal", async () => {
		const { source } = fake([true], {
			disable: async () => {
				throw new ProviderApiError("GitHub Advanced Security is not enabled", 403);
			},
		});
		const step = await defaultCodeScanningStep(source, true, false);
		expect(step).toMatchObject({ status: "skip", reason: "plan" });
	});

	it("changes nothing on a dry run", async () => {
		const { source, disable, getSecurity } = fake([true]);
		const step = await defaultCodeScanningStep(source, true, true);
		expect(step.status).toBe("dry-run");
		expect(disable).not.toHaveBeenCalled();
		expect(getSecurity).not.toHaveBeenCalled();
	});

	it("turns the default setup on for a repo with no scan:code task", async () => {
		const { source, enable, disable } = fake([]);
		const step = await defaultCodeScanningStep(source, false, false);
		expect(enable).toHaveBeenCalledOnce();
		expect(disable).not.toHaveBeenCalled();
		expect(step).toMatchObject({ step: "enableCodeScanning", status: "ok", message: "run 1" });
	});

	it("still turns it off when the state cannot be read before or after", async () => {
		const { source, disable, getSecurity } = fake([]);
		getSecurity.mockRejectedValue(new ProviderApiError("Boom", 500));
		const step = await defaultCodeScanningStep(source, true, false);
		expect(disable).toHaveBeenCalledOnce();
		expect(step).toMatchObject({ status: "ok", message: "default setup off" });
	});
});
