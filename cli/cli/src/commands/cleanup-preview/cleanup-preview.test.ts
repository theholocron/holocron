import { checkbox } from "@inquirer/prompts";
import { fakeLogger } from "@theholocron/observability/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../config/index.js";
import { type DeploymentRecord, type PluginImporter, PluginLoader, type PullRequest } from "../../plugin/index.js";
import { runCleanupPreview } from "./cleanup-preview.js";

vi.mock("@inquirer/prompts", () => ({
	checkbox: vi.fn(),
}));

const mockCheckbox = vi.mocked(checkbox);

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

const PR_MERGED: PullRequest = {
	number: 42,
	title: "fix: something",
	state: "closed",
	merged: true,
	branch: "fix/something",
	url: "https://github.com/theholocron/holocron/pull/42",
};

const PR_OPEN: PullRequest = { ...PR_MERGED, state: "open", merged: false };
const PR_CLOSED_UNMERGED: PullRequest = { ...PR_MERGED, merged: false };

const DEPLOYMENT: DeploymentRecord = {
	id: "my-project:deploy-abc",
	url: "https://abc.my-project.pages.dev",
	branch: "my-project-pr-42",
	status: "ready",
	createdAt: "2026-08-28T00:00:00Z",
};

function makeSource(pr: PullRequest) {
	return {
		providerName: "github",
		key: "source" as const,
		getPullRequest: vi.fn().mockResolvedValue(pr),
	};
}

function makeDeployment(deployments: DeploymentRecord[] = [DEPLOYMENT]) {
	return {
		providerName: "cloudflare",
		key: "deployment" as const,
		listPreviewDeployments: vi.fn().mockResolvedValue(deployments),
		deletePreviewDeployments: vi.fn().mockResolvedValue(deployments.length),
	};
}

function makePlugins(pr: PullRequest, deployments?: DeploymentRecord[]) {
	const source = makeSource(pr);
	const deployment = makeDeployment(deployments);
	const loaded = loadedFrom({
		name: "demo",
		providers: { source: "github", deployment: "cloudflare" },
	});
	const loader = makeLoaderWith(loaded, {
		"@theholocron/holocron-plugin-github": makePlugin("github", { source }),
		"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", { deployment }),
	});
	return { loaded, loader, source, deployment };
}

describe("runCleanupPreview", () => {
	beforeEach(() => vi.clearAllMocks());
	it("throws when source capability is not configured", async () => {
		const loaded = loadedFrom({ name: "demo", providers: {} });
		const loader = makeLoaderWith(loaded, {});
		await expect(
			runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				loader,
				print: () => {},
			})
		).rejects.toThrow(/source capability is not configured/);
	});

	it("throws when the source provider does not support getPullRequest", async () => {
		const loaded = loadedFrom({ name: "demo", providers: { source: "github" } });
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-github": makePlugin("github", {
				source: { providerName: "github", key: "source" },
			}),
		});
		await expect(
			runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				loader,
				print: () => {},
			})
		).rejects.toThrow(/does not support getPullRequest/);
	});

	it("uses console.log when no print function is provided", async () => {
		const { loaded, loader } = makePlugins(PR_MERGED, []);
		const report = await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader,
		});
		expect(report.status).toBe("none");
	});

	it("coerces non-Error thrown by getPullRequest to string message", async () => {
		const loaded = loadedFrom({ name: "demo", providers: { source: "github" } });
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-github": makePlugin("github", {
				source: {
					providerName: "github",
					key: "source",
					getPullRequest: vi.fn().mockRejectedValue("not found"),
				},
			}),
		});
		await expect(
			runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				loader,
				print: () => {},
			})
		).rejects.toThrow("not found");
	});

	it("throws when getPullRequest fails", async () => {
		const loaded = loadedFrom({ name: "demo", providers: { source: "github" } });
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-github": makePlugin("github", {
				source: {
					providerName: "github",
					key: "source",
					getPullRequest: vi.fn().mockRejectedValue(new Error("not found")),
				},
			}),
		});
		await expect(
			runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				loader,
				print: () => {},
			})
		).rejects.toThrow(/Failed to fetch PR #42/);
	});

	it("throws when deployment capability is not configured", async () => {
		const loaded = loadedFrom({ name: "demo", providers: { source: "github" } });
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-github": makePlugin("github", { source: makeSource(PR_MERGED) }),
		});
		await expect(
			runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				loader,
				print: () => {},
			})
		).rejects.toThrow(/deployment capability is not configured/);
	});

	it("throws when deployment provider does not support preview cleanup", async () => {
		const loaded = loadedFrom({ name: "demo", providers: { source: "github", deployment: "cloudflare" } });
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-github": makePlugin("github", { source: makeSource(PR_MERGED) }),
			"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", {
				deployment: { providerName: "cloudflare", key: "deployment" },
			}),
		});
		await expect(
			runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				loader,
				print: () => {},
			})
		).rejects.toThrow(/does not support preview cleanup/);
	});

	it("returns status=none when no deployments are found", async () => {
		const { loaded, loader } = makePlugins(PR_MERGED, []);
		const report = await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader,
			print: () => {},
		});
		expect(report.status).toBe("none");
		expect(report.found).toBe(0);
		expect(report.deleted).toBe(0);
	});

	it("pre-selects all deployments for a closed/merged PR", async () => {
		mockCheckbox.mockResolvedValueOnce([DEPLOYMENT.id]);
		const { loaded, loader } = makePlugins(PR_MERGED);
		await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader,
			print: () => {},
		});
		const choices = mockCheckbox.mock.calls[0]?.[0]?.choices as Array<{ checked: boolean }>;
		expect(choices.every((c) => c.checked)).toBe(true);
	});

	it("pre-selects nothing for an open PR", async () => {
		mockCheckbox.mockResolvedValueOnce([]);
		const { loaded, loader } = makePlugins(PR_OPEN);
		await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader,
			print: () => {},
		});
		const choices = mockCheckbox.mock.calls[0]?.[0]?.choices as Array<{ checked: boolean }>;
		expect(choices.every((c) => !c.checked)).toBe(true);
	});

	it("deletes selected deployments and returns status=ok", async () => {
		mockCheckbox.mockResolvedValueOnce([DEPLOYMENT.id]);
		const { loaded, loader, deployment } = makePlugins(PR_MERGED);
		const log = fakeLogger();
		const report = await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader,
			print: () => {},
			logger: log,
		});
		expect(deployment.deletePreviewDeployments).toHaveBeenCalledWith("my-project", [DEPLOYMENT.id]);
		expect(report.status).toBe("ok");
		expect(report.deleted).toBe(1);

		expect(log.info).toHaveBeenCalledWith(expect.objectContaining({ pr: 42 }), "cleanup-preview: start");
		expect(log.info).toHaveBeenCalledWith(
			expect.objectContaining({ deleted: 1, status: "ok" }),
			"cleanup-preview: done"
		);
	});

	describe("--closed (a config with no source provider, #3022)", () => {
		it("skips the pull request lookup and names the PR and project when the source is missing without it", async () => {
			const loaded = loadedFrom({ name: "demo", providers: { deployment: "cloudflare" } });
			const deployment = makeDeployment();
			const loader = makeLoaderWith(loaded, {
				"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", { deployment }),
			});
			const err = await runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				yes: true,
				loader,
				print: () => {},
			}).catch((e: unknown) => e);
			expect((err as Error).message).toMatch(/PR #42 cannot be looked up \(project my-project\)/);
			expect((err as Error).message).toMatch(/--closed/);

			const report = await runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				repo: "theholocron/holocron",
				yes: true,
				closed: true,
				loader,
				print: () => {},
			});
			expect(deployment.listPreviewDeployments).toHaveBeenCalledWith("my-project", "holocron-pr-42");
			expect(deployment.deletePreviewDeployments).toHaveBeenCalledWith("my-project", [DEPLOYMENT.id]);
			expect(report).toMatchObject({ status: "ok", found: 1, deleted: 1 });
		});
	});

	describe("--yes (CI, holocron#1021)", () => {
		it("deletes every deployment found without asking", async () => {
			const { loaded, loader, deployment } = makePlugins(PR_MERGED);
			const report = await runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				yes: true,
				loader,
				print: () => {},
			});
			expect(mockCheckbox).not.toHaveBeenCalled();
			expect(deployment.deletePreviewDeployments).toHaveBeenCalledWith("my-project", [DEPLOYMENT.id]);
			expect(report).toMatchObject({ status: "ok", found: 1, deleted: 1 });
		});

		it("also cleans a closed pull request that was not merged", async () => {
			const { loaded, loader } = makePlugins(PR_CLOSED_UNMERGED);
			const report = await runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				yes: true,
				loader,
				print: () => {},
			});
			expect(report.status).toBe("ok");
		});

		it("refuses a pull request that is still open, and deletes nothing", async () => {
			const { loaded, loader, deployment } = makePlugins(PR_OPEN);
			const report = await runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				yes: true,
				loader,
				print: () => {},
			});
			expect(report.status).toBe("fail");
			expect(report.message).toContain("still open");
			expect(deployment.deletePreviewDeployments).not.toHaveBeenCalled();
			expect(mockCheckbox).not.toHaveBeenCalled();
		});

		it("is a success with nothing to do when no deployment is tagged for the pull request", async () => {
			const { loaded, loader, deployment } = makePlugins(PR_MERGED, []);
			const report = await runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				yes: true,
				loader,
				print: () => {},
			});
			expect(report.status).toBe("none");
			expect(deployment.deletePreviewDeployments).not.toHaveBeenCalled();
		});
	});

	it("returns status=aborted when nothing is selected", async () => {
		mockCheckbox.mockResolvedValueOnce([]);
		const { loaded, loader } = makePlugins(PR_MERGED);
		const report = await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader,
			print: () => {},
		});
		expect(report.status).toBe("aborted");
		expect(report.deleted).toBe(0);
	});

	it("returns status=aborted when checkbox throws (Ctrl-C)", async () => {
		mockCheckbox.mockRejectedValueOnce(new Error("User force closed"));
		const { loaded, loader } = makePlugins(PR_MERGED);
		const report = await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader,
			print: () => {},
		});
		expect(report.status).toBe("aborted");
	});

	it("returns status=fail when deletePreviewDeployments throws", async () => {
		mockCheckbox.mockResolvedValueOnce([DEPLOYMENT.id]);
		const { loaded } = makePlugins(PR_MERGED);
		const { deployment } = makePlugins(PR_MERGED);
		deployment.deletePreviewDeployments.mockRejectedValueOnce(new Error("API error"));
		const failLoader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-github": makePlugin("github", { source: makeSource(PR_MERGED) }),
			"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", { deployment }),
		});
		const report = await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader: failLoader,
			print: () => {},
		});
		expect(report.status).toBe("fail");
		expect(report.message).toContain("API error");
	});

	it("throws when listPreviewDeployments fails", async () => {
		const loaded = loadedFrom({ name: "demo", providers: { source: "github", deployment: "cloudflare" } });
		const deployment = makeDeployment();
		deployment.listPreviewDeployments.mockRejectedValueOnce(new Error("list failed"));
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-github": makePlugin("github", { source: makeSource(PR_MERGED) }),
			"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", { deployment }),
		});
		await expect(
			runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				loader,
				print: () => {},
			})
		).rejects.toThrow(/Failed to list deployments/);
	});

	it("coerces non-Error thrown by listPreviewDeployments to string message", async () => {
		const loaded = loadedFrom({ name: "demo", providers: { source: "github", deployment: "cloudflare" } });
		const deployment = makeDeployment();
		deployment.listPreviewDeployments.mockRejectedValueOnce("network timeout");
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-github": makePlugin("github", { source: makeSource(PR_MERGED) }),
			"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", { deployment }),
		});
		await expect(
			runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test" },
				prNumber: 42,
				project: "my-project",
				loader,
				print: () => {},
			})
		).rejects.toThrow("network timeout");
	});

	it("uses --repo override when looking up the PR and deriving the branch alias", async () => {
		mockCheckbox.mockResolvedValueOnce([]);
		const { loaded, loader, source } = makePlugins(PR_MERGED);
		const report = await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			repo: "theholocron/clients",
			loader,
			print: () => {},
		});
		expect(source.getPullRequest).toHaveBeenCalledWith(42, "theholocron/clients");
		expect(report.branch).toBe("clients-pr-42");
	});

	it("shows 'closed (not merged)' label for a closed unmerged PR", async () => {
		mockCheckbox.mockResolvedValueOnce([]);
		const lines: string[] = [];
		const { loaded, loader } = makePlugins(PR_CLOSED_UNMERGED);
		await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader,
			print: (l) => lines.push(l),
		});
		expect(lines.some((l) => l.includes("closed (not merged)"))).toBe(true);
	});

	it("uses plural form when multiple deployments exist and are deleted", async () => {
		const d2: DeploymentRecord = { ...DEPLOYMENT, id: "my-project:deploy-def" };
		mockCheckbox.mockResolvedValueOnce([DEPLOYMENT.id, d2.id]);
		const { loaded } = makePlugins(PR_MERGED);
		const deployment = makeDeployment([DEPLOYMENT, d2]);
		deployment.deletePreviewDeployments.mockResolvedValueOnce(2);
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-github": makePlugin("github", { source: makeSource(PR_MERGED) }),
			"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", { deployment }),
		});
		const lines: string[] = [];
		const report = await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader,
			print: (l) => lines.push(l),
		});
		expect(report.deleted).toBe(2);
		expect(lines.some((l) => l.includes("2 deployments"))).toBe(true);
		expect(lines.some((l) => l.includes("Found 2 deployments"))).toBe(true);
	});

	it("uses full id as label when id has no colon, and omits date when createdAt is absent", async () => {
		const bare: DeploymentRecord = {
			id: "deploy-bare",
			url: "https://bare.pages.dev",
			branch: null,
			status: "ready",
		};
		let capturedName = "";
		mockCheckbox.mockImplementationOnce(async (opts: { choices: readonly unknown[] }) => {
			const first = opts.choices[0] as { name: string; value: string };
			capturedName = first?.name ?? "";
			return [];
		});
		const { loaded } = makePlugins(PR_MERGED);
		await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader: makeLoaderWith(loaded, {
				"@theholocron/holocron-plugin-github": makePlugin("github", { source: makeSource(PR_MERGED) }),
				"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", {
					deployment: makeDeployment([bare]),
				}),
			}),
			print: () => {},
		});
		expect(capturedName).toContain("deploy-bare");
		expect(capturedName).not.toContain("2026");
	});

	it("coerces non-Error thrown by deletePreviewDeployments to string message", async () => {
		mockCheckbox.mockResolvedValueOnce([DEPLOYMENT.id]);
		const { loaded } = makePlugins(PR_MERGED);
		const deployment = makeDeployment();
		deployment.deletePreviewDeployments.mockRejectedValueOnce("network timeout");
		const loader = makeLoaderWith(loaded, {
			"@theholocron/holocron-plugin-github": makePlugin("github", { source: makeSource(PR_MERGED) }),
			"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", { deployment }),
		});
		const report = await runCleanupPreview({
			loaded,
			context: { repoRoot: "/tmp/test" },
			prNumber: 42,
			project: "my-project",
			loader,
			print: () => {},
		});
		expect(report.status).toBe("fail");
		expect(report.message).toBe("network timeout");
	});

	describe("the pull request's preview domain", () => {
		const HOST = "feat-x-api.rando-id.dev";
		function withDomain(deployments: DeploymentRecord[] = [DEPLOYMENT]) {
			const deployment = {
				...makeDeployment(deployments),
				previewDomain: "<branch-slug>-<app>.rando-id.dev",
				listBranchDomains: vi.fn().mockResolvedValue([{ domain: HOST, gitBranch: "feat/x" }]),
				removeCustomDomain: vi.fn().mockResolvedValue(true),
			};
			const dns = {
				providerName: "cloudflare",
				key: "dns" as const,
				listRecords: vi.fn().mockResolvedValue([{ id: "r1", type: "CNAME", name: HOST, content: "c" }]),
				deleteRecord: vi.fn().mockResolvedValue(undefined),
			};
			const loaded = loadedFrom({ name: "demo", providers: { deployment: "vercel", dns: "cloudflare" } });
			const loader = makeLoaderWith(loaded, {
				"@theholocron/holocron-plugin-vercel": makePlugin("vercel", { deployment }),
				"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", { dns }),
			});
			const run = (extra = {}) =>
				runCleanupPreview({
					loaded,
					context: { repoRoot: "/tmp/test" },
					prNumber: 42,
					project: "p",
					repo: "o/holocron",
					yes: true,
					closed: true,
					loader,
					print: () => {},
					...extra,
				});
			return { deployment, dns, run };
		}

		it("removes the host and its record after the previews", async () => {
			const s = withDomain();
			const report = await s.run({ app: "api", headBranch: "feat/x" });
			expect(s.deployment.removeCustomDomain).toHaveBeenCalledWith("p", HOST);
			expect(s.dns.deleteRecord).toHaveBeenCalledWith("rando-id.dev", "r1");
			expect(report).toMatchObject({ status: "ok", domain: { status: "ok", hostname: HOST } });
		});

		it("removes it even when no preview deployment is left", async () => {
			const s = withDomain([]);
			const report = await s.run({ app: "api", headBranch: "feat/x" });
			expect(report.status).toBe("none");
			expect(s.deployment.removeCustomDomain).toHaveBeenCalled();
		});

		it("removes nothing, and says so, without the branch or the app", async () => {
			const s = withDomain();
			expect((await s.run({ app: "api" })).domain?.status).toBe("skip");
			expect((await s.run({ headBranch: "feat/x" })).domain?.status).toBe("skip");
			expect(s.deployment.removeCustomDomain).not.toHaveBeenCalled();
		});

		it("fails with the domain's own message when no preview is left and the domain cannot be removed", async () => {
			const s = withDomain([]);
			s.deployment.removeCustomDomain.mockRejectedValue(new Error("403 forbidden"));
			const report = await s.run({ app: "api", headBranch: "feat/x" });
			expect(report).toMatchObject({
				status: "fail",
				found: 0,
				message: expect.stringContaining("403 forbidden"),
			});
		});

		it("takes the head branch from the pull request when it is closed and none is given", async () => {
			const s = withDomain();
			const source = makeSource({ ...PR_MERGED, branch: "feat/x" });
			const loaded = loadedFrom({
				name: "demo",
				providers: { deployment: "vercel", dns: "cloudflare", source: "github" },
			});
			const loader = makeLoaderWith(loaded, {
				"@theholocron/holocron-plugin-vercel": makePlugin("vercel", { deployment: s.deployment }),
				"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", { dns: s.dns }),
				"@theholocron/holocron-plugin-github": makePlugin("github", { source }),
			});
			const report = await runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test", repo: "o/holocron" },
				prNumber: 42,
				project: "p",
				yes: true,
				app: "api",
				loader,
				print: () => {},
			});
			expect(report.domain).toMatchObject({ status: "ok", hostname: HOST });
		});

		it("names the head branch as missing when a closed pull request has none and none is given", async () => {
			const s = withDomain();
			const loaded = loadedFrom({
				name: "demo",
				providers: { deployment: "vercel", dns: "cloudflare", source: "github" },
			});
			const source = makeSource({ ...PR_MERGED, branch: "n/a" });
			const loader = makeLoaderWith(loaded, {
				"@theholocron/holocron-plugin-vercel": makePlugin("vercel", { deployment: s.deployment }),
				"@theholocron/holocron-plugin-cloudflare": makePlugin("cloudflare", { dns: s.dns }),
				"@theholocron/holocron-plugin-github": makePlugin("github", { source }),
			});
			const report = await runCleanupPreview({
				loaded,
				context: { repoRoot: "/tmp/test", repo: "o/holocron" },
				prNumber: 42,
				project: "p",
				yes: true,
				app: "api",
				loader,
				print: () => {},
			});
			expect(report.domain).toMatchObject({ status: "skip", message: expect.stringContaining("no head branch") });
		});

		it("removes the host alone when no dns provider is configured", async () => {
			const s = withDomain();
			const loaded = loadedFrom({ name: "demo", providers: { deployment: "vercel" } });
			const loader = makeLoaderWith(loaded, {
				"@theholocron/holocron-plugin-vercel": makePlugin("vercel", { deployment: s.deployment }),
			});
			const report = await s.run({ app: "api", headBranch: "feat/x", loaded, loader });
			expect(s.deployment.removeCustomDomain).toHaveBeenCalledWith("p", HOST);
			expect(s.dns.deleteRecord).not.toHaveBeenCalled();
			expect(report.domain?.status).toBe("ok");
		});

		it("does not fail the run when the dns provider has no token", async () => {
			const s = withDomain();
			s.dns.listRecords.mockRejectedValue(
				Object.assign(new Error("no Cloudflare API token found"), { name: "AuthError" })
			);
			const report = await s.run({ app: "api", headBranch: "feat/x" });
			expect(report).toMatchObject({ status: "ok", domain: { status: "skip" } });
			expect(s.deployment.removeCustomDomain).not.toHaveBeenCalled();
		});

		it("fails the run when the domain cannot be removed", async () => {
			const s = withDomain();
			s.deployment.removeCustomDomain.mockRejectedValue(new Error("403 forbidden"));
			const report = await s.run({ app: "api", headBranch: "feat/x" });
			expect(report).toMatchObject({ status: "fail", message: expect.stringContaining("403 forbidden") });
		});
	});

	describe("the pull request's API address variable (#3420)", () => {
		function withApiEnv(deployments: DeploymentRecord[] = [DEPLOYMENT]) {
			const deployment = { ...makeDeployment(deployments), removeBranchEnvVar: vi.fn().mockResolvedValue(true) };
			const loaded = loadedFrom({ name: "demo", providers: { deployment: "vercel" } });
			const loader = makeLoaderWith(loaded, {
				"@theholocron/holocron-plugin-vercel": makePlugin("vercel", { deployment }),
			});
			const run = (extra = {}) =>
				runCleanupPreview({
					loaded,
					context: { repoRoot: "/tmp/test" },
					prNumber: 42,
					project: "web-project",
					repo: "o/holocron",
					yes: true,
					closed: true,
					headBranch: "feat/x",
					apiEnv: "NEXT_PUBLIC_RANDO_API_URL",
					loader,
					print: () => {},
					...extra,
				});
			return { deployment, run };
		}

		it("removes the variable scoped to the branch after the previews", async () => {
			const s = withApiEnv();
			const report = await s.run();
			expect(s.deployment.removeBranchEnvVar).toHaveBeenCalledWith(
				"web-project",
				"NEXT_PUBLIC_RANDO_API_URL",
				"feat/x"
			);
			expect(report).toMatchObject({ status: "ok", apiEnv: { status: "ok" } });
		});

		it("removes it even when no preview deployment is left", async () => {
			const s = withApiEnv([]);
			const report = await s.run();
			expect(report.status).toBe("none");
			expect(report.apiEnv?.status).toBe("ok");
			expect(s.deployment.removeBranchEnvVar).toHaveBeenCalledTimes(1);
		});

		it("touches no variable when none was named", async () => {
			const s = withApiEnv();
			const report = await s.run({ apiEnv: undefined });
			expect(s.deployment.removeBranchEnvVar).not.toHaveBeenCalled();
			expect(report.apiEnv).toBeUndefined();
		});

		it("says so, and removes nothing, with no head branch", async () => {
			const s = withApiEnv();
			const report = await s.run({ headBranch: undefined });
			expect(s.deployment.removeBranchEnvVar).not.toHaveBeenCalled();
			expect(report.apiEnv).toMatchObject({ status: "skip", message: expect.stringContaining("no head branch") });
		});

		it("takes the head branch from the pull request when it is closed and none is given", async () => {
			const s = withApiEnv();
			const source = makeSource({ ...PR_MERGED, branch: "feat/x" });
			const loaded = loadedFrom({ name: "demo", providers: { deployment: "vercel", source: "github" } });
			const loader = makeLoaderWith(loaded, {
				"@theholocron/holocron-plugin-vercel": makePlugin("vercel", { deployment: s.deployment }),
				"@theholocron/holocron-plugin-github": makePlugin("github", { source }),
			});
			const report = await s.run({ loaded, loader, closed: false, headBranch: undefined });
			expect(s.deployment.removeBranchEnvVar).toHaveBeenCalledWith(
				"web-project",
				"NEXT_PUBLIC_RANDO_API_URL",
				"feat/x"
			);
			expect(report.apiEnv?.status).toBe("ok");
		});

		it("warns and carries on when the provider has no branch-scoped variables", async () => {
			const s = withApiEnv();
			const bare = { ...s.deployment, removeBranchEnvVar: undefined };
			const loaded = loadedFrom({ name: "demo", providers: { deployment: "vercel" } });
			const loader = makeLoaderWith(loaded, {
				"@theholocron/holocron-plugin-vercel": makePlugin("vercel", { deployment: bare }),
			});
			const report = await s.run({ loaded, loader });
			expect(report).toMatchObject({ status: "ok", apiEnv: { status: "skip" } });
		});

		it("fails the run, with the variable's own message, when it cannot be removed", async () => {
			const s = withApiEnv();
			s.deployment.removeBranchEnvVar.mockRejectedValue(new Error("403 forbidden"));
			expect(await s.run()).toMatchObject({ status: "fail", message: expect.stringContaining("403 forbidden") });
			const none = withApiEnv([]);
			none.deployment.removeBranchEnvVar.mockRejectedValue(new Error("403 forbidden"));
			expect(await none.run()).toMatchObject({ status: "fail", found: 0 });
		});
	});
});
