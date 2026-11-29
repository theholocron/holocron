import { describe, expect, it, vi } from "vitest";

import type { Deployment } from "../../../plugin/index.js";
import type { SetupStepResult } from "../run-step/index.js";
import { ensureInstanceProject } from "./ensure-instance-project.js";

function setup(domain?: Deployment["ensureCustomDomain"]) {
	const steps: SetupStepResult[] = [];
	const ensureProject = vi.fn(async () => undefined);
	const deploy = { ensureProject, ensureCustomDomain: domain } as unknown as Deployment;
	return { steps, ensureProject, deploy, report: (step: SetupStepResult) => steps.push(step) };
}

describe("ensureInstanceProject", () => {
	it("makes the project with no framework preset, because an instance is a bare function", async () => {
		const { steps, ensureProject, deploy, report } = setup();
		await ensureInstanceProject({
			deploy,
			dns: () => undefined,
			instance: { project: "sentinel-preview" },
			dryRun: false,
			report,
		});
		expect(ensureProject).toHaveBeenCalledWith({ name: "sentinel-preview", framework: null });
		expect(steps.map((step) => [step.step, step.status])).toEqual([["ensureProject sentinel-preview", "ok"]]);
	});

	it("attaches the domain when the instance names one", async () => {
		const ensureCustomDomain = vi.fn(async () => null);
		const { steps, deploy, report } = setup(ensureCustomDomain);
		await ensureInstanceProject({
			deploy,
			dns: () => undefined,
			instance: { project: "sentinel-preview", domain: "sentinel-preview.example.dev" },
			dryRun: false,
			report,
		});
		expect(ensureCustomDomain).toHaveBeenCalledWith("sentinel-preview", "sentinel-preview.example.dev");
		expect(steps.map((step) => step.step)).toEqual([
			"ensureProject sentinel-preview",
			"ensureCustomDomain sentinel-preview.example.dev",
		]);
	});

	it("writes nothing on a dry run", async () => {
		const { steps, ensureProject, deploy, report } = setup(async () => null);
		await ensureInstanceProject({
			deploy,
			dns: () => undefined,
			instance: { project: "sentinel-preview", domain: "sentinel-preview.example.dev" },
			dryRun: true,
			report,
		});
		expect(ensureProject).not.toHaveBeenCalled();
		expect(steps.map((step) => step.status)).toEqual(["dry-run", "dry-run"]);
	});
});
