import { describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import type { InstanceSetup } from "../run-new-instance/run-new-instance.type.js";
import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import { createAppSeam } from "./create-app-seam.js";

const CONTEXT: InstanceSeamContext = { cwd: "/repo/apps/sentinel", dryRun: false, tokens: {}, print: vi.fn() };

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
		appNames: ["SENTINEL_GITHUB_APP_ID", "SENTINEL_GITHUB_APP_PRIVATE_KEY", "SENTINEL_WEBHOOK_SECRET"],
		appInstance: "Sentinel - preview",
		tokens: [],
		...overrides,
	};
}

const ENTRY = { name: "Sentinel - preview", manifest: "apps/sentinel/github-app.manifest.json", layer: "preview" };

function deps(overrides: Record<string, unknown> = {}) {
	return {
		resolveApp: vi.fn(async () => ({ repoRoot: "/repo", names: ["sentinel"] })),
		loadConfig: vi.fn(
			async () => ({ resolved: { org: "theholocron", githubApps: [ENTRY] } }) as unknown as LoadedConfig
		),
		runGithubAppCreate: vi.fn(async (_input: Record<string, unknown>) => ({
			status: "ok" as const,
			slug: "theholocron-sentinel-preview",
			appId: 1,
		})),
		interactive: vi.fn(() => true),
		...overrides,
	};
}

describe("createAppSeam", () => {
	it("makes the App from the root config's entry, collecting its credentials, and gives the install link", async () => {
		const d = deps();
		const collect = vi.fn();
		const outcome = await createAppSeam(CONTEXT, setup(), collect, d as never);
		expect(outcome).toEqual({
			status: "ok",
			installUrl: "https://github.com/apps/theholocron-sentinel-preview/installations/new",
		});
		expect(d.resolveApp).toHaveBeenCalledWith("sentinel", "/repo/apps/sentinel");
		expect(d.loadConfig).toHaveBeenCalledWith("/repo");
		expect(d.runGithubAppCreate).toHaveBeenCalledWith({
			dir: "/repo",
			manifest: "apps/sentinel/github-app.manifest.json",
			name: "theholocron-sentinel-preview",
			webhookUrl: "https://sentinel-preview.example.dev/api/webhook",
			org: "theholocron",
			webhookSecretVar: "SENTINEL_WEBHOOK_SECRET",
			collect,
			print: CONTEXT.print,
			interactive: true,
		});
	});

	it("uses the organization the command was given, and the instance's own webhook secret name", async () => {
		const d = deps();
		await createAppSeam(
			{ ...CONTEXT, org: "flag-org" },
			setup({ appNames: ["X_APP_ID", "X_APP_PRIVATE_KEY", "X_HOOK_WEBHOOK_SECRET"] }),
			vi.fn(),
			d as never
		);
		expect(d.runGithubAppCreate).toHaveBeenCalledWith(
			expect.objectContaining({
				org: "flag-org",
				name: "flag-org-sentinel-preview",
				webhookSecretVar: "X_HOOK_WEBHOOK_SECRET",
			})
		);
	});

	it("falls back to the default webhook secret name, and makes the App under no organization when there is none", async () => {
		const d = deps({
			loadConfig: vi.fn(async () => ({ resolved: { githubApps: [ENTRY] } }) as unknown as LoadedConfig),
			runGithubAppCreate: vi.fn(async (_input: Record<string, unknown>) => ({ status: "ok" as const })),
		});
		const outcome = await createAppSeam(CONTEXT, setup({ appNames: [] }), vi.fn(), d as never);
		expect(outcome).toEqual({ status: "ok" });
		const input = (d.runGithubAppCreate as unknown as { mock: { calls: [Record<string, unknown>][] } }).mock
			.calls[0]?.[0] as Record<string, unknown>;
		expect(input.webhookSecretVar).toBe("SENTINEL_WEBHOOK_SECRET");
		expect(input.name).toBe("sentinel-preview");
		expect(input).not.toHaveProperty("org");
	});

	it("fails when the layer has no githubApps entry", async () => {
		const d = deps();
		const outcome = await createAppSeam(CONTEXT, setup({ appInstance: undefined as never }), vi.fn(), d as never);
		expect(outcome.status).toBe("fail");
		expect(outcome.message).toMatch(/no `githubApps` entry/);
		expect(d.runGithubAppCreate).not.toHaveBeenCalled();
	});

	it("fails when the instance names no domain", async () => {
		const outcome = await createAppSeam(CONTEXT, setup({ domain: undefined as never }), vi.fn(), deps() as never);
		expect(outcome.status).toBe("fail");
		expect(outcome.message).toMatch(/no domain/);
	});

	it("fails when the root config lacks the entry, or has no githubApps at all", async () => {
		const missing = deps({
			loadConfig: vi.fn(
				async () => ({ resolved: { githubApps: [{ ...ENTRY, name: "Other" }] } }) as unknown as LoadedConfig
			),
		});
		expect((await createAppSeam(CONTEXT, setup(), vi.fn(), missing as never)).message).toMatch(
			/no `githubApps` entry named "Sentinel - preview"/
		);
		const none = deps({ loadConfig: vi.fn(async () => ({ resolved: {} }) as unknown as LoadedConfig) });
		expect((await createAppSeam(CONTEXT, setup(), vi.fn(), none as never)).status).toBe("fail");
		expect(missing.runGithubAppCreate).not.toHaveBeenCalled();
	});

	it("fails when the App was not made, pointing at the lines above", async () => {
		const d = deps({ runGithubAppCreate: vi.fn(async () => ({ status: "fail" as const })) });
		const outcome = await createAppSeam(CONTEXT, setup(), vi.fn(), d as never);
		expect(outcome).toEqual({ status: "fail", message: "the App was not made: see the lines above for why" });
	});

	it("fails, rather than throws, when something throws", async () => {
		const d = deps({
			resolveApp: vi.fn(async () => {
				throw new Error("cannot read the workspace");
			}),
		});
		expect(await createAppSeam(CONTEXT, setup(), vi.fn(), d as never)).toEqual({
			status: "fail",
			message: "cannot read the workspace",
		});
	});

	it("asks the terminal by default", async () => {
		const stdin = process.stdin as { isTTY?: boolean };
		const was = stdin.isTTY;
		stdin.isTTY = false;
		try {
			const d = deps();
			const { interactive: _unused, ...rest } = d;
			await createAppSeam(CONTEXT, setup(), vi.fn(), rest as never);
			expect(d.runGithubAppCreate).toHaveBeenCalledWith(expect.objectContaining({ interactive: false }));
		} finally {
			stdin.isTTY = was;
		}
	});
});
