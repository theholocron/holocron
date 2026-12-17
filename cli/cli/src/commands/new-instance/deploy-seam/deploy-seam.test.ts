import { describe, expect, it, vi } from "vitest";

import type { InstanceSetup } from "../run-new-instance/run-new-instance.type.js";
import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import { deploySeam } from "./deploy-seam.js";

const CONTEXT: InstanceSeamContext = { cwd: "/repo", dryRun: false, tokens: {}, print: vi.fn() };
const SETUP = { app: "sentinel", target: "preview" } as InstanceSetup;
const APP = { name: "sentinel", dir: "/repo/apps/sentinel" };
const LOADED_APP = {
	app: APP,
	loaded: { marker: "loaded" },
	context: { marker: "context" },
	loader: { marker: "loader" },
};

function deps(report: { status: string; message: string } | Error) {
	return {
		loadApp: vi.fn(async () => LOADED_APP as never),
		parseAppEnv: vi.fn(() => ({ targets: ["preview"] })),
		runAppDeploy: vi.fn(async (_input: unknown) => {
			if (report instanceof Error) throw report;
			return report;
		}),
		buildApp: vi.fn(),
		stageDeploy: vi.fn(),
		runDeployFromFiles: vi.fn(),
		runDeploy: vi.fn(),
	};
}

describe("deploySeam", () => {
	it("deploys the app for the instance's target with the real collaborators passed through, and reports ok", async () => {
		const d = deps({ status: "ok", message: "deployed" });
		expect(await deploySeam(CONTEXT, SETUP, d as never)).toEqual({ status: "ok", message: "deployed" });
		expect(d.parseAppEnv).toHaveBeenCalledWith(["preview"]);
		const input = d.runAppDeploy.mock.calls[0]?.[0] as unknown as {
			app: unknown;
			env: unknown;
			print: unknown;
			build: unknown;
			stage: unknown;
			deployFiles: unknown;
			deployGit: unknown;
			load: () => Promise<unknown>;
		};
		expect(input.app).toBe(APP);
		expect(input.env).toEqual({ targets: ["preview"] });
		expect(input.print).toBe(CONTEXT.print);
		expect(input.build).toBe(d.buildApp);
		expect(input.stage).toBe(d.stageDeploy);
		expect(input.deployFiles).toBe(d.runDeployFromFiles);
		expect(input.deployGit).toBe(d.runDeploy);
		expect(await input.load()).toEqual({
			loaded: LOADED_APP.loaded,
			context: LOADED_APP.context,
			loader: LOADED_APP.loader,
		});
	});

	it("fails with the report's message", async () => {
		const d = deps({ status: "fail", message: "the project does not serve the domain" });
		expect(await deploySeam(CONTEXT, SETUP, d as never)).toEqual({
			status: "fail",
			message: "the project does not serve the domain",
		});
	});

	it("is ok, and says it wrote nothing, for a dry run", async () => {
		const d = deps({ status: "dry-run", message: "would deploy" });
		const outcome = await deploySeam(CONTEXT, SETUP, d as never);
		expect(outcome.status).toBe("ok");
		expect(outcome.message).toMatch(/dry run/);
	});

	it("fails, rather than throws, when the run throws", async () => {
		const d = deps(new Error("build exploded"));
		expect(await deploySeam(CONTEXT, SETUP, d as never)).toEqual({ status: "fail", message: "build exploded" });
	});

	it("fails, rather than throws, when the app cannot be loaded", async () => {
		const d = deps({ status: "ok", message: "" });
		d.loadApp.mockRejectedValueOnce(new Error('no app named "sentinel"'));
		expect(await deploySeam(CONTEXT, SETUP, d as never)).toEqual({
			status: "fail",
			message: 'no app named "sentinel"',
		});
		expect(d.runAppDeploy).not.toHaveBeenCalled();
	});
});
