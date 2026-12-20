import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { fakeLogger } from "@theholocron/observability/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../config/index.js";
import { type PluginImporter, PluginLoader } from "../../plugin/index.js";
import { isInstallFailure, runDeploy, runDeployFromFiles, waitForDeployment } from "./deploy.js";

function loadedFrom(rawConfig: Parameters<typeof resolveConfig>[0]): LoadedConfig {
	return {
		resolved: resolveConfig(rawConfig),
		filepath: "/tmp/test/holocron.config.json",
	};
}

function makePlugin(name: string, caps: Record<string, unknown>) {
	return {
		createPlugin: (_opts: Record<string, unknown>) => ({
			name,
			capabilities: Object.fromEntries(Object.entries(caps).map(([k, impl]) => [k, () => impl])),
		}),
	};
}

/** A provider's `getDeployment()` that reports every deployment finished — `runDeploy*` waits for a terminal status (holocron#911). */
async function readyDeployment(id: string) {
	return { id, url: "ignored.vercel.app", branch: null, status: "ready" as const };
}

function makeLoaderWith(loaded: LoadedConfig, modules: Record<string, unknown>): PluginLoader {
	const importer = vi.fn(async (pkg: string) => {
		if (!(pkg in modules)) throw new Error(`MODULE_NOT_FOUND: ${pkg}`);
		return modules[pkg] as Awaited<ReturnType<PluginImporter>>;
	});
	return new PluginLoader(
		loaded.resolved,
		{ repoRoot: "/tmp/test", repo: "theholocron/holocron" },
		importer as unknown as PluginImporter
	);
}

describe("runDeploy", () => {
	it("triggers a deployment via the configured provider", async () => {
		const triggerCalls: Array<{ projectId: string; branch: string; target?: string }> = [];
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", {
				vault: { providerName: "1password" },
			}),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: async (id: string) => ({
						id,
						url: "demo-abc.vercel.app",
						branch: "feat/x",
						status: "ready" as const,
					}),
					triggerDeployment: async (input: { projectId: string; branch: string; target?: string }) => {
						triggerCalls.push(input);
						return {
							id: "dpl_1",
							url: "demo-abc.vercel.app",
							branch: input.branch,
							status: "queued" as const,
						};
					},
				},
			}),
		});

		const log = fakeLogger();
		const report = await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "feat/x",
			loader,
			print: () => {},
			logger: log,
		});

		expect(triggerCalls).toHaveLength(1);
		expect(triggerCalls[0]).toMatchObject({
			projectId: "prj_123",
			branch: "feat/x",
		});
		expect(report.status).toBe("ok");
		expect(report.deployment?.url).toBe("demo-abc.vercel.app");

		expect(log.info).toHaveBeenCalledWith(expect.objectContaining({ branch: "feat/x" }), "deploy: start");
		expect(log.info).toHaveBeenCalledWith(
			expect.objectContaining({ status: "queued", url: "demo-abc.vercel.app" }),
			"deploy: triggered"
		);
		expect(log.info).toHaveBeenCalledWith(expect.objectContaining({ status: "ready" }), "deploy: ready");
	});

	it("prints the success URL with an https:// scheme (provider returns a bare hostname)", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					triggerDeployment: async () => ({
						id: "dpl_1",
						url: "demo-abc.vercel.app",
						branch: "main",
						status: "queued" as const,
					}),
				},
			}),
		});

		const lines: string[] = [];
		await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: (line) => lines.push(line),
		});

		expect(lines.some((l) => /(^|\s)https:\/\/demo-abc\.vercel\.app(\s|$)/.test(l))).toBe(true);
	});

	it("leaves an already-schemed URL untouched", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					triggerDeployment: async () => ({
						id: "dpl_1",
						url: "https://demo-abc.vercel.app",
						branch: "main",
						status: "queued" as const,
					}),
				},
			}),
		});

		const lines: string[] = [];
		await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: (line) => lines.push(line),
		});

		expect(lines.some((l) => l.includes("https://https://"))).toBe(false);
		expect(lines.some((l) => /(^|\s)https:\/\/demo-abc\.vercel\.app(\s|$)/.test(l))).toBe(true);
	});

	it("passes named target through (production / staging)", async () => {
		const triggerCalls: Array<{ target?: string }> = [];
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					triggerDeployment: async (input: { target?: string }) => {
						triggerCalls.push(input);
						return {
							id: "dpl_1",
							url: "demo.vercel.app",
							branch: "main",
							status: "queued" as const,
						};
					},
				},
			}),
		});

		await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "main",
			target: "production",
			loader,
			print: () => {},
		});

		expect(triggerCalls[0]?.target).toBe("production");
	});

	it("hands previewKey to a preview trigger and never to a named target", async () => {
		const triggerCalls: Array<{ target?: string; previewKey?: string }> = [];
		const loaded = loadedFrom({ name: "demo", providers: { vault: "1password", deployment: "vercel" } });
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					triggerDeployment: async (input: { target?: string; previewKey?: string }) => {
						triggerCalls.push(input);
						return { id: "dpl_1", url: "demo.vercel.app", branch: "main", status: "queued" as const };
					},
				},
			}),
		});
		const base = {
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: () => {},
		};

		await runDeploy({ ...base, previewKey: "demo-pr-3" });
		await runDeploy({ ...base, previewKey: "demo-pr-3", target: "production" });

		expect(triggerCalls[0]?.previewKey).toBe("demo-pr-3");
		expect(triggerCalls[1]).not.toHaveProperty("previewKey");
	});

	it("hands gitBranch to the provider only when one is given", async () => {
		const triggerCalls: Array<{ gitBranch?: string }> = [];
		const loaded = loadedFrom({ name: "demo", providers: { vault: "1password", deployment: "vercel" } });
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					triggerDeployment: async (input: { gitBranch?: string }) => {
						triggerCalls.push(input);
						return { id: "dpl_1", url: "demo.vercel.app", branch: "main", status: "queued" as const };
					},
				},
			}),
		});
		const base = {
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "a".repeat(40),
			loader,
			print: () => {},
		};

		await runDeploy({ ...base, gitBranch: "preview" });
		await runDeploy(base);

		expect(triggerCalls[0]?.gitBranch).toBe("preview");
		expect(triggerCalls[1]).not.toHaveProperty("gitBranch");
	});

	it("errors when deployment capability is not configured", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
		});

		await expect(
			runDeploy({
				loaded,
				context: { repoRoot: "/tmp/test" },
				projectId: "prj_123",
				branch: "main",
				loader,
				print: () => {},
			})
		).rejects.toThrow(/deployment capability is not configured/);
	});

	it("hands noCache to the provider only when it is asked for (#3388)", async () => {
		const triggerCalls: Array<{ noCache?: boolean }> = [];
		const loaded = loadedFrom({ name: "demo", providers: { vault: "1password", deployment: "vercel" } });
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					triggerDeployment: async (input: { noCache?: boolean }) => {
						triggerCalls.push(input);
						return { id: "dpl_1", url: "demo.vercel.app", branch: "main", status: "queued" as const };
					},
				},
			}),
		});
		const base = {
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: () => {},
		};

		await runDeploy({ ...base, noCache: true });
		await runDeploy(base);

		expect(triggerCalls[0]?.noCache).toBe(true);
		expect(triggerCalls[1]).not.toHaveProperty("noCache");
	});

	it("dry-run says when the build cache would be skipped, and only then (#3388)", async () => {
		const loaded = loadedFrom({ name: "demo", providers: { vault: "1password", deployment: "vercel" } });
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					triggerDeployment: async () => ({}),
				},
			}),
		});
		const base = {
			loaded,
			context: { repoRoot: "/tmp/test", dryRun: true },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: () => {},
		};

		expect((await runDeploy({ ...base, noCache: true })).message).toMatch(/branch=main, noCache\)$/);
		expect((await runDeploy(base)).message).not.toContain("noCache");
	});

	it("dry-run skips the actual triggerDeployment call", async () => {
		let called = false;
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					triggerDeployment: async () => {
						called = true;
						return { id: "", url: "", branch: "", status: "queued" as const };
					},
				},
			}),
		});

		const report = await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test", dryRun: true },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: () => {},
		});

		expect(called).toBe(false);
		expect(report.status).toBe("dry-run");
		expect(report.deployment).toBeNull();
		expect(report.message).toContain("projectId=prj_123");
	});

	it("dry-run includes target in message when target is provided", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					triggerDeployment: async () => ({ id: "", url: "", branch: "", status: "queued" as const }),
				},
			}),
		});

		const report = await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test", dryRun: true },
			projectId: "prj_123",
			branch: "main",
			target: "production",
			loader,
			print: () => {},
		});

		expect(report.status).toBe("dry-run");
		expect(report.message).toContain("target=production");
	});

	it("returns status=fail with the error message when the provider throws", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					triggerDeployment: async () => {
						throw new Error("no linked GitHub repo");
					},
				},
			}),
		});

		const report = await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: () => {},
		});

		expect(report.status).toBe("fail");
		expect(report.message).toContain("no linked GitHub repo");
	});

	it("returns status=fail with string coercion when a non-Error is thrown", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					triggerDeployment: async () => {
						throw "network timeout";
					},
				},
			}),
		});

		const report = await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: () => {},
		});

		expect(report.status).toBe("fail");
		expect(report.message).toBe("network timeout");
	});
});

describe("runDeployFromFiles", () => {
	function fakeFs(files: Record<string, string>) {
		const walkFiles = (dir: string) => Object.keys(files).map((rel) => `${dir}/${rel}`);
		const readFile = (abs: string) => {
			for (const [rel, content] of Object.entries(files)) {
				if (abs.endsWith(rel)) return content;
			}
			throw new Error(`unexpected read: ${abs}`);
		};
		return { walkFiles, readFile };
	}

	it("deploys the walked files via the configured provider's deployFunction", async () => {
		const deployCalls: Array<{ projectId: string; config: { files: Record<string, string>; target?: string } }> =
			[];
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					deployFunction: async (projectId: string, config: { files: Record<string, string> }) => {
						deployCalls.push({ projectId, config });
						return { deploymentId: "dpl_1", url: "sentinel-abc.vercel.app" };
					},
				},
			}),
		});

		const log = fakeLogger();
		const { walkFiles, readFile } = fakeFs({ "api/webhook.js": "export default () => {};" });
		const report = await runDeployFromFiles({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			dir: "/tmp/sentinel-dist",
			loader,
			print: () => {},
			logger: log,
			walkFiles,
			readFile,
		});

		expect(deployCalls).toHaveLength(1);
		expect(deployCalls[0]?.projectId).toBe("prj_123");
		expect(deployCalls[0]?.config.files).toEqual({ "api/webhook.js": "export default () => {};" });
		expect(report.status).toBe("ok");
		expect(report.deployment).toEqual({ deploymentId: "dpl_1", url: "sentinel-abc.vercel.app" });
		expect(log.info).toHaveBeenCalledWith(expect.objectContaining({ fileCount: 1 }), "deploy: start (files)");
	});

	it("prints the success URL with an https:// scheme (provider returns a bare hostname)", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					deployFunction: async () => ({ deploymentId: "dpl_1", url: "sentinel-abc.vercel.app" }),
				},
			}),
		});

		const lines: string[] = [];
		const { walkFiles, readFile } = fakeFs({ "index.js": "x" });
		await runDeployFromFiles({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			dir: "/tmp/dist",
			loader,
			print: (line) => lines.push(line),
			walkFiles,
			readFile,
		});

		expect(lines.some((l) => /(^|\s)https:\/\/sentinel-abc\.vercel\.app(\s|$)/.test(l))).toBe(true);
	});

	it("passes named target through", async () => {
		const deployCalls: Array<{ target?: string }> = [];
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					deployFunction: async (_projectId: string, config: { target?: string }) => {
						deployCalls.push(config);
						return { deploymentId: "dpl_1", url: "x" };
					},
				},
			}),
		});

		const { walkFiles, readFile } = fakeFs({ "index.js": "x" });
		await runDeployFromFiles({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			dir: "/tmp/dist",
			target: "production",
			loader,
			print: () => {},
			walkFiles,
			readFile,
		});

		expect(deployCalls[0]?.target).toBe("production");
	});

	describe("the preview key (holocron#1021)", () => {
		const deployWith = async (extra: { previewKey?: string; target?: "production" }) => {
			const deployCalls: Array<{ meta?: Record<string, string> }> = [];
			const loaded = loadedFrom({ name: "demo", providers: { vault: "1password", deployment: "vercel" } });
			const loader = makeLoaderWith(loaded, {
				"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
				"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
					deployment: {
						providerName: "vercel",
						getDeployment: readyDeployment,
						deployFunction: async (_projectId: string, config: { meta?: Record<string, string> }) => {
							deployCalls.push(config);
							return { deploymentId: "dpl_1", url: "x" };
						},
					},
				}),
			});
			const { walkFiles, readFile } = fakeFs({ "index.js": "x" });
			await runDeployFromFiles({
				loaded,
				context: { repoRoot: "/tmp/test" },
				projectId: "prj_123",
				dir: "/tmp/dist",
				loader,
				print: () => {},
				walkFiles,
				readFile,
				...extra,
			});
			return deployCalls[0];
		};

		it("tags a preview with the key, so cleanup can find it by the pull request", async () => {
			expect((await deployWith({ previewKey: "holocron-pr-7" }))?.meta).toEqual({
				holocronPreview: "holocron-pr-7",
			});
		});

		it("tags nothing when there is no key", async () => {
			expect(await deployWith({})).not.toHaveProperty("meta");
		});

		it("never tags a named target, which cleanup must not be able to find", async () => {
			expect(await deployWith({ previewKey: "holocron-pr-7", target: "production" })).not.toHaveProperty("meta");
		});
	});

	it("errors when deployment capability is not configured", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
		});

		await expect(
			runDeployFromFiles({
				loaded,
				context: { repoRoot: "/tmp/test" },
				projectId: "prj_123",
				dir: "/tmp/dist",
				loader,
				print: () => {},
				walkFiles: () => [],
				readFile: () => "",
			})
		).rejects.toThrow(/deployment capability is not configured/);
	});

	it("errors clearly when the configured provider has no deployFunction", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "cloudflare" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", {
				deployment: { providerName: "cloudflare" },
			}),
		});

		await expect(
			runDeployFromFiles({
				loaded,
				context: { repoRoot: "/tmp/test" },
				projectId: "prj_123",
				dir: "/tmp/dist",
				loader,
				print: () => {},
				walkFiles: () => [],
				readFile: () => "",
			})
		).rejects.toThrow(/does not support deploying from files/);
	});

	it("dry-run skips the actual deployFunction call", async () => {
		let called = false;
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					deployFunction: async () => {
						called = true;
						return { deploymentId: "", url: "" };
					},
				},
			}),
		});

		const { walkFiles, readFile } = fakeFs({ "index.js": "x" });
		const report = await runDeployFromFiles({
			loaded,
			context: { repoRoot: "/tmp/test", dryRun: true },
			projectId: "prj_123",
			dir: "/tmp/dist",
			loader,
			print: () => {},
			walkFiles,
			readFile,
		});

		expect(called).toBe(false);
		expect(report.status).toBe("dry-run");
		expect(report.deployment).toBeNull();
		expect(report.message).toContain("files=1");
	});

	it("dry-run message includes target when provided", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					deployFunction: async () => ({ deploymentId: "", url: "" }),
				},
			}),
		});

		const { walkFiles, readFile } = fakeFs({ "index.js": "x" });
		const report = await runDeployFromFiles({
			loaded,
			context: { repoRoot: "/tmp/test", dryRun: true },
			projectId: "prj_123",
			dir: "/tmp/dist",
			target: "production",
			loader,
			print: () => {},
			walkFiles,
			readFile,
		});

		expect(report.status).toBe("dry-run");
		expect(report.message).toContain("target=production");
	});

	it("returns status=fail with the error message when the provider throws", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					deployFunction: async () => {
						throw new Error("invalid files array");
					},
				},
			}),
		});

		const { walkFiles, readFile } = fakeFs({ "index.js": "x" });
		const report = await runDeployFromFiles({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			dir: "/tmp/dist",
			loader,
			print: () => {},
			walkFiles,
			readFile,
		});

		expect(report.status).toBe("fail");
		expect(report.message).toContain("invalid files array");
	});

	it("returns status=fail with string coercion when a non-Error is thrown", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					deployFunction: async () => {
						throw "network timeout";
					},
				},
			}),
		});

		const { walkFiles, readFile } = fakeFs({ "index.js": "x" });
		const report = await runDeployFromFiles({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			dir: "/tmp/dist",
			loader,
			print: () => {},
			walkFiles,
			readFile,
		});

		expect(report.status).toBe("fail");
		expect(report.message).toBe("network timeout");
	});

	it("defaults print to console.log when omitted", async () => {
		const loaded = loadedFrom({
			name: "demo",
			providers: { vault: "1password", deployment: "vercel" },
		});
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
				deployment: {
					providerName: "vercel",
					getDeployment: readyDeployment,
					deployFunction: async () => ({ deploymentId: "dpl_1", url: "x" }),
				},
			}),
		});
		const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

		const { walkFiles, readFile } = fakeFs({ "index.js": "x" });
		const report = await runDeployFromFiles({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			dir: "/tmp/dist",
			loader,
			walkFiles,
			readFile,
		});

		expect(report.status).toBe("ok");
		expect(logSpy).toHaveBeenCalled();
		logSpy.mockRestore();
	});

	describe("default walkFiles/readFile (real filesystem)", () => {
		let dir: string;

		afterEach(() => {
			if (dir) rmSync(dir, { recursive: true, force: true });
		});

		it("recursively reads real files (including a dist/ subdir — not skipped, unlike holocron new repo's walker), skipping .git/node_modules/.turbo, keyed relative + POSIX-separated", async () => {
			dir = mkdtempSync(join(tmpdir(), "holocron-deploy-test-"));
			mkdirSync(join(dir, "api"), { recursive: true });
			mkdirSync(join(dir, "dist"), { recursive: true });
			mkdirSync(join(dir, "node_modules", "x"), { recursive: true });
			mkdirSync(join(dir, ".git"), { recursive: true });
			writeFileSync(join(dir, "api", "webhook.js"), "export default () => {};");
			writeFileSync(join(dir, "dist", "index.mjs"), "export const handleWebhookRequest = () => {};");
			writeFileSync(join(dir, "package.json"), "{}");
			writeFileSync(join(dir, "node_modules", "x", "index.js"), "should be skipped");
			writeFileSync(join(dir, ".git", "HEAD"), "should be skipped");

			const deployCalls: Array<{ files: Record<string, string> }> = [];
			const loaded = loadedFrom({
				name: "demo",
				providers: { vault: "1password", deployment: "vercel" },
			});
			const loader = makeLoaderWith(loaded, {
				"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
				"@theholocron/holocron-plugin-vercel": makePlugin("vercel", {
					deployment: {
						providerName: "vercel",
						getDeployment: readyDeployment,
						deployFunction: async (_projectId: string, config: { files: Record<string, string> }) => {
							deployCalls.push(config);
							return { deploymentId: "dpl_1", url: "x" };
						},
					},
				}),
			});

			const report = await runDeployFromFiles({
				loaded,
				context: { repoRoot: "/tmp/test" },
				projectId: "prj_123",
				dir,
				loader,
				print: () => {},
			});

			expect(report.status).toBe("ok");
			expect(deployCalls[0]?.files).toEqual({
				"api/webhook.js": "export default () => {};",
				"dist/index.mjs": "export const handleWebhookRequest = () => {};",
				"package.json": "{}",
			});
		});
	});
});

describe("waiting for the deployment to finish (holocron#911)", () => {
	type Status = "queued" | "building" | "ready" | "error" | "cancelled";

	/** A Vercel-like provider whose getDeployment() walks through `statuses`, repeating the last one. */
	function sequencedProvider(statuses: Status[], errorMessage?: string) {
		let calls = 0;
		return {
			providerName: "vercel",
			getDeployment: vi.fn(async (id: string) => {
				const status = statuses[Math.min(calls++, statuses.length - 1)]!;
				return {
					id,
					url: "demo-abc.vercel.app",
					branch: null,
					status,
					...(status === "error" && errorMessage ? { errorMessage } : {}),
				};
			}),
			triggerDeployment: async () => ({
				id: "dpl_1",
				url: "demo-abc.vercel.app",
				branch: "main",
				status: "queued" as const,
			}),
			deployFunction: async () => ({ deploymentId: "dpl_1", url: "sentinel-abc.vercel.app" }),
		};
	}

	function loaderFor(provider: ReturnType<typeof sequencedProvider>) {
		const loaded = loadedFrom({ name: "demo", providers: { vault: "1password", deployment: "vercel" } });
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: { providerName: "1password" } }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", { deployment: provider }),
		});
		return { loaded, loader };
	}

	const noSleep = { sleep: async () => {} };

	it("polls through queued/building and reports ok only once the deployment is ready", async () => {
		const provider = sequencedProvider(["building", "building", "ready"]);
		const { loaded, loader } = loaderFor(provider);
		const lines: string[] = [];

		const report = await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: (l) => lines.push(l),
			logger: fakeLogger(),
			wait: noSleep,
		});

		expect(provider.getDeployment).toHaveBeenCalledTimes(3);
		expect(report.status).toBe("ok");
		expect(lines.join("\n")).toContain("ready — https://demo-abc.vercel.app");
	});

	it("reports fail with the provider's own reason when the build ends in error -- the false positive this fixes", async () => {
		const provider = sequencedProvider(["building", "error"], 'Command "npm install" exited with 1');
		const { loaded, loader } = loaderFor(provider);
		const log = fakeLogger();
		const lines: string[] = [];

		const report = await runDeployFromFiles({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "sentinel",
			dir: "/tmp/deploy",
			target: "production",
			loader,
			print: (l) => lines.push(l),
			logger: log,
			walkFiles: () => ["/tmp/deploy/api/webhook.mjs"],
			readFile: () => "export default {}",
			wait: noSleep,
			retry: { attempts: 1 },
		});

		expect(report.status).toBe("fail");
		expect(report.message).toContain('deployment dpl_1 ended error: Command "npm install" exited with 1');
		expect(lines.join("\n")).toContain("https://sentinel-abc.vercel.app");
		expect(log.warn).toHaveBeenCalledWith(
			expect.objectContaining({ id: "dpl_1", status: "error", reason: 'Command "npm install" exited with 1' }),
			"deploy: failed (files)"
		);
	});

	it("reports fail for a cancelled git deployment, without an errorMessage suffix", async () => {
		const provider = sequencedProvider(["cancelled"]);
		const { loaded, loader } = loaderFor(provider);

		const report = await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: () => {},
			logger: fakeLogger(),
			wait: noSleep,
		});

		expect(report.status).toBe("fail");
		expect(report.message).toBe("deployment dpl_1 ended cancelled");
	});

	it("doesn't poll when the trigger already returned a terminal status", async () => {
		const provider = sequencedProvider(["ready"]);
		provider.triggerDeployment = async () => ({
			id: "dpl_1",
			url: "demo-abc.vercel.app",
			branch: "main",
			status: "ready" as never,
		});
		const { loaded, loader } = loaderFor(provider);

		const report = await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: () => {},
			logger: fakeLogger(),
			wait: noSleep,
		});

		expect(report.status).toBe("ok");
		expect(provider.getDeployment).not.toHaveBeenCalled();
	});

	it("gives up after the timeout and reports fail instead of hanging", async () => {
		const provider = sequencedProvider(["building"]);
		const { loaded, loader } = loaderFor(provider);
		let clock = 0;

		const report = await runDeploy({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_123",
			branch: "main",
			loader,
			print: () => {},
			logger: fakeLogger(),
			wait: {
				timeoutMs: 30_000,
				intervalMs: 10_000,
				now: () => clock,
				sleep: async (ms) => {
					clock += ms;
				},
			},
		});

		expect(report.status).toBe("fail");
		expect(report.message).toBe("deployment dpl_1 still building after 30s — check the provider's dashboard");
		// t=0, 10s, 20s, 30s -- the 30s poll is past the deadline.
		expect(provider.getDeployment).toHaveBeenCalledTimes(4);
	});

	it("waitForDeployment's defaults sleep for real between polls", async () => {
		vi.useFakeTimers();
		try {
			const provider = sequencedProvider(["building", "ready"]);
			const pending = waitForDeployment(provider as never, "dpl_1");
			await vi.advanceTimersByTimeAsync(5_000);
			await expect(pending).resolves.toMatchObject({ status: "ready" });
			expect(provider.getDeployment).toHaveBeenCalledTimes(2);
		} finally {
			vi.useRealTimers();
		}
	});
});

describe("retrying a files deployment whose install fails (holocron#2406)", () => {
	const INSTALL_ERROR = 'Command "npm install" exited with 1';

	/** A provider whose n-th deployment ends with `outcomes[n]` (the last repeats). */
	function provider(outcomes: string[]) {
		let deployed = 0;
		const byId = new Map<string, string>();
		return {
			providerName: "vercel",
			deployFunction: vi.fn(async () => {
				const id = `dpl_${++deployed}`;
				byId.set(id, outcomes[Math.min(deployed - 1, outcomes.length - 1)]!);
				return { deploymentId: id, url: `sentinel-${deployed}.vercel.app` };
			}),
			getDeployment: vi.fn(async (id: string) => {
				const outcome = byId.get(id)!;
				return outcome === "ready"
					? { id, url: "x.vercel.app", branch: null, status: "ready" as const }
					: { id, url: "x.vercel.app", branch: null, status: "error" as const, errorMessage: outcome };
			}),
		};
	}

	async function run(p: ReturnType<typeof provider>, retry?: Parameters<typeof runDeployFromFiles>[0]["retry"]) {
		const loaded = loadedFrom({ name: "demo", providers: { vault: "1password", deployment: "vercel" } });
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-1password": makePlugin("1p", { vault: {} }),
			"@theholocron/holocron-plugin-vercel": makePlugin("vercel", { deployment: p }),
		});
		const lines: string[] = [];
		const report = await runDeployFromFiles({
			loaded,
			context: { repoRoot: "/tmp/test" },
			projectId: "prj_1",
			dir: "/d",
			loader,
			print: (l) => lines.push(l),
			logger: fakeLogger(),
			walkFiles: () => ["/d/a.js"],
			readFile: () => "x",
			wait: { sleep: async () => {} },
			...(retry ? { retry } : {}),
		});
		return { report, text: lines.join("\n") };
	}

	it("redeploys after a transient install failure and succeeds", async () => {
		const p = provider([INSTALL_ERROR, "ready"]);
		const sleep = vi.fn(async () => {});
		const { report, text } = await run(p, { sleep });
		expect(p.deployFunction).toHaveBeenCalledTimes(2);
		expect(sleep).toHaveBeenCalledExactlyOnceWith(60_000);
		expect(report.status).toBe("ok");
		expect(text).toContain("retrying in 60s (attempt 2 of 3)");
		expect(text).toContain("sentinel-1.vercel.app");
	});

	it("fails with the URL, the install error and the manual command when every try fails", async () => {
		const p = provider([INSTALL_ERROR]);
		const sleep = vi.fn(async () => {});
		const { report } = await run(p, { sleep });
		expect(p.deployFunction).toHaveBeenCalledTimes(3);
		expect(sleep.mock.calls).toEqual([[60_000], [120_000]]);
		expect(report.status).toBe("fail");
		expect(report.message).toContain(INSTALL_ERROR);
		expect(report.message).toContain("https://sentinel-3.vercel.app");
		expect(report.message).toContain("after 3 attempts");
		expect(report.message).toContain("run deploy");
	});

	it("repeats the last delay and says 'attempt' for a single try", async () => {
		const sleep = vi.fn(async () => {});
		await run(provider([INSTALL_ERROR]), { attempts: 3, delaysMs: [5], sleep });
		expect(sleep.mock.calls).toEqual([[5], [5]]);
		const once = await run(provider([INSTALL_ERROR]), { attempts: 0, sleep });
		expect(once.report.message).toContain("after 1 attempt)");
	});

	it("uses no wait at all when the delay list is empty", async () => {
		const sleep = vi.fn(async () => {});
		await run(provider([INSTALL_ERROR, "ready"]), { delaysMs: [], sleep });
		expect(sleep).toHaveBeenCalledExactlyOnceWith(0);
	});

	it("never retries a failure that is not an install", async () => {
		const p = provider(['Command "pnpm run build" exited with 1']);
		const sleep = vi.fn(async () => {});
		const { report, text } = await run(p, { sleep });
		expect(p.deployFunction).toHaveBeenCalledTimes(1);
		expect(sleep).not.toHaveBeenCalled();
		expect(report.status).toBe("fail");
		expect(text).toContain("https://sentinel-1.vercel.app");
		expect(report.message).not.toContain("by hand");
	});

	it("sleeps for real by default between tries", async () => {
		vi.useFakeTimers();
		try {
			const pending = run(provider([INSTALL_ERROR, "ready"]));
			await vi.advanceTimersByTimeAsync(60_000);
			expect((await pending).report.status).toBe("ok");
		} finally {
			vi.useRealTimers();
		}
	});

	it("isInstallFailure matches only an errored install", () => {
		const rec = (status: "error" | "ready", errorMessage?: string) =>
			({ id: "d", url: "u", branch: null, status, ...(errorMessage ? { errorMessage } : {}) }) as never;
		expect(isInstallFailure(rec("error", 'Command "pnpm install" exited'))).toBe(true);
		expect(isInstallFailure(rec("error"))).toBe(false);
		expect(isInstallFailure(rec("ready", "npm install"))).toBe(false);
	});
});
