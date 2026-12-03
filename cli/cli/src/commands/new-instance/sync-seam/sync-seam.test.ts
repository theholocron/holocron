import { describe, expect, it, vi } from "vitest";

import type { InstanceSetup } from "../run-new-instance/run-new-instance.type.js";
import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import { syncSeam } from "./sync-seam.js";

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
		runAppSync: vi.fn(async (_input: unknown) => {
			if (report instanceof Error) throw report;
			return report;
		}),
		resolveEnvironmentId: vi.fn(async (layer: string) => `o/r - ${layer}`),
		runSecretsSync: vi.fn(),
	};
}

describe("syncSeam", () => {
	it("syncs the app for the instance's target over its own loaded config and reports ok", async () => {
		const d = deps({ status: "ok", message: "synced" });
		expect(await syncSeam(CONTEXT, SETUP, d as never)).toEqual({ status: "ok", message: "synced" });
		expect(d.parseAppEnv).toHaveBeenCalledWith(["preview"]);
		const input = d.runAppSync.mock.calls[0]?.[0] as unknown as {
			app: unknown;
			env: unknown;
			print: unknown;
			syncSecrets: unknown;
			load: () => Promise<unknown>;
			resolveEnvironment: (layer: string) => Promise<string>;
		};
		expect(input.app).toBe(APP);
		expect(input.env).toEqual({ targets: ["preview"] });
		expect(input.print).toBe(CONTEXT.print);
		expect(input.syncSecrets).toBe(d.runSecretsSync);
		expect(await input.load()).toEqual({
			loaded: LOADED_APP.loaded,
			context: LOADED_APP.context,
			loader: LOADED_APP.loader,
		});
		expect(await input.resolveEnvironment("preview")).toBe("o/r - preview");
		expect(d.resolveEnvironmentId).toHaveBeenCalledWith("preview", { repoRoot: APP.dir });
	});

	it("fails with the report's message", async () => {
		const d = deps({ status: "fail", message: "no deploy keys" });
		expect(await syncSeam(CONTEXT, SETUP, d as never)).toEqual({ status: "fail", message: "no deploy keys" });
	});

	it("is ok, and says it skipped, for an app with nothing to sync", async () => {
		const d = deps({ status: "nothing", message: "no destination" });
		const outcome = await syncSeam(CONTEXT, SETUP, d as never);
		expect(outcome.status).toBe("ok");
		expect(outcome.message).toMatch(/skipped/);
	});

	it("fails, rather than throws, when the run throws", async () => {
		const d = deps(new Error("Vercel GET /v9/projects -> 403"));
		expect(await syncSeam(CONTEXT, SETUP, d as never)).toEqual({
			status: "fail",
			message: "Vercel GET /v9/projects -> 403",
		});
	});

	it("fails, rather than throws, when the app cannot be loaded", async () => {
		const d = deps({ status: "ok", message: "" });
		d.loadApp.mockRejectedValueOnce(new Error('no app named "sentinel"'));
		expect(await syncSeam(CONTEXT, SETUP, d as never)).toEqual({
			status: "fail",
			message: 'no app named "sentinel"',
		});
		expect(d.runAppSync).not.toHaveBeenCalled();
	});
});
