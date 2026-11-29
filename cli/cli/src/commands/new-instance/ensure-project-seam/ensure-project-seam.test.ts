import { describe, expect, it, vi } from "vitest";

import type { SetupStepResult } from "../../setup/run-step/index.js";
import type { InstanceSetup } from "../run-new-instance/run-new-instance.type.js";
import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import { ensureProjectSeam } from "./ensure-project-seam.js";

const CONTEXT: InstanceSeamContext = { cwd: "/repo", dryRun: false, tokens: {}, print: () => {} };

function setup(overrides: Partial<InstanceSetup> = {}): InstanceSetup {
	return {
		app: "sentinel",
		target: "preview",
		layer: "preview",
		project: "sentinel-preview",
		domain: "sentinel-preview.example.dev",
		environment: "o/r - preview",
		copyEnvironment: "o/r - prod",
		declaration: { generate: [], values: {}, copy: [] },
		filter: { keys: [], prefixes: [] },
		appNames: [],
		tokens: [],
		...overrides,
	};
}

const OK: SetupStepResult = { capability: "deployment", step: "ensureProject sentinel-preview", status: "ok" };

function loaderOf(providers: Record<string, unknown>) {
	return {
		has: vi.fn((name: string) => name in providers),
		get: vi.fn((name: string) => providers[name]),
	};
}

describe("ensureProjectSeam", () => {
	it("makes the project and domain through ensureInstanceProject, returning the steps it reported", async () => {
		const deploy = { providerName: "vercel" };
		const dns = { providerName: "cloudflare" };
		const loader = loaderOf({ deployment: deploy, dns });
		const ensureInstanceProject = vi.fn(
			async (input: { report: (s: SetupStepResult) => void; dns: () => unknown }) => {
				input.report(OK);
				expect(input.dns()).toBe(dns);
			}
		);
		const steps = await ensureProjectSeam(CONTEXT, setup(), false, {
			loadApp: vi.fn(async () => ({ loader }) as never),
			ensureInstanceProject: ensureInstanceProject as never,
		});
		expect(steps).toEqual([OK]);
		expect(ensureInstanceProject).toHaveBeenCalledWith(
			expect.objectContaining({
				deploy,
				dryRun: false,
				instance: { project: "sentinel-preview", domain: "sentinel-preview.example.dev" },
			})
		);
	});

	it("passes a dry run on, and an instance with no domain without one", async () => {
		const loader = loaderOf({ deployment: {} });
		const ensureInstanceProject = vi.fn(async (input: { dns: () => unknown }) => {
			expect(input.dns()).toBeUndefined();
		});
		await ensureProjectSeam(CONTEXT, setup({ domain: undefined as never }), true, {
			loadApp: vi.fn(async () => ({ loader }) as never),
			ensureInstanceProject: ensureInstanceProject as never,
		});
		expect(ensureInstanceProject).toHaveBeenCalledWith(
			expect.objectContaining({ dryRun: true, instance: { project: "sentinel-preview" } })
		);
	});

	it("fails when the app configures no deployment provider, without calling the step", async () => {
		const ensureInstanceProject = vi.fn();
		const steps = await ensureProjectSeam(CONTEXT, setup(), false, {
			loadApp: vi.fn(async () => ({ loader: loaderOf({}) }) as never),
			ensureInstanceProject: ensureInstanceProject as never,
		});
		expect(steps).toEqual([
			{
				capability: "deployment",
				step: "ensureProject sentinel-preview",
				status: "fail",
				message: "the app configures no `deployment` provider",
			},
		]);
		expect(ensureInstanceProject).not.toHaveBeenCalled();
	});

	it("keeps the steps that ran and adds a failing one when the step throws", async () => {
		const ensureInstanceProject = vi.fn(async (input: { report: (s: SetupStepResult) => void }) => {
			input.report(OK);
			throw new Error("Vercel POST /v11/projects -> 403");
		});
		const steps = await ensureProjectSeam(CONTEXT, setup(), false, {
			loadApp: vi.fn(async () => ({ loader: loaderOf({ deployment: {} }) }) as never),
			ensureInstanceProject: ensureInstanceProject as never,
		});
		expect(steps).toHaveLength(2);
		expect(steps[0]).toBe(OK);
		expect(steps[1]).toMatchObject({ status: "fail", message: expect.stringContaining("403") });
	});

	it("fails, rather than throws, when the app cannot be loaded", async () => {
		const steps = await ensureProjectSeam(CONTEXT, setup(), false, {
			loadApp: vi.fn(async () => {
				throw new Error('no app named "sentinel" in this workspace (apps: none found)');
			}),
		});
		expect(steps).toEqual([
			expect.objectContaining({ status: "fail", message: expect.stringContaining('no app named "sentinel"') }),
		]);
	});
});
