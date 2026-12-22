import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";

import { DCO_CHECK } from "@theholocron/astromech";
import type { CheckRow } from "@theholocron/kyber/ui";
import { fakeLogger } from "@theholocron/observability/testing";
import { describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../config/index.js";
import {
	type LabelDef,
	MissingTokenError,
	type PluginImporter,
	PluginLoader,
	ProviderApiError,
	type SourceSecurity,
} from "../../plugin/index.js";
import { capabilityValues } from "../repo-properties/capability-property/index.js";
import { CANONICAL_LABELS } from "../setup/labels.js";
import { BALANCED_REPO_SETTINGS } from "../setup/repo-settings.js";
import { runDoctorRepo } from "./doctor-repo.js";

type Raw = Parameters<typeof resolveConfig>[0];

const loadedWith = (extra: Record<string, unknown> = {}): LoadedConfig => ({
	resolved: resolveConfig({ name: "demo", providers: { source: "github" }, ...extra } as Raw),
	filepath: "/tmp/test/holocron.config.json",
});

function loaderWith(
	loaded: LoadedConfig,
	source: Record<string, unknown> | null,
	repoRoot = "/tmp/test"
): PluginLoader {
	const importer = vi.fn(async (pkg: string) => {
		if (pkg !== "@theholocron/holocron-plugin-github" || !source) throw new Error(`MODULE_NOT_FOUND: ${pkg}`);
		return {
			createPlugin: () => ({
				name: "gh",
				capabilities: { source: () => ({ providerName: "github", ...source }) },
			}),
		} as unknown as Awaited<ReturnType<PluginImporter>>;
	});
	return new PluginLoader(loaded.resolved, { repoRoot }, importer as unknown as PluginImporter);
}

async function run(loaded: LoadedConfig, source: Record<string, unknown> | null, repoRoot = "/tmp/test") {
	const lines: string[] = [];
	const report = await runDoctorRepo({
		loaded,
		context: { repoRoot },
		loader: loaderWith(loaded, source, repoRoot),
		print: (l) => lines.push(stripVTControlCharacters(l)),
		logger: fakeLogger(),
	});
	return { report, lines };
}

const info = (over: Record<string, unknown> = {}) => ({
	description: "A demo",
	homepage: "https://demo.dev",
	defaultBranch: "alpha",
	topics: ["a", "b"],
	settings: { ...BALANCED_REPO_SETTINGS, default_branch: "alpha" },
	...over,
});
const ALL_ON: SourceSecurity = {
	vulnerabilityAlerts: true,
	automatedSecurityFixes: true,
	secretScanning: true,
	secretScanningPushProtection: true,
	privateVulnerabilityReporting: true,
	codeScanningDefaultSetup: true,
};
const labels = (): LabelDef[] => CANONICAL_LABELS.map((l) => ({ ...l }));
const byId = (rows: CheckRow[], id: string) => rows.find((r) => r.id === id)!;

describe("doctor repo — what is checked", () => {
	it("checks only labels and security when the config declares nothing else", async () => {
		const { report, lines } = await run(loadedWith(), {
			checkPropertyValues: async () => [],
			getOrgPropertyValues: async () => capabilityValues(),
			listLabels: async () => labels(),
			getSecurity: async () => ALL_ON,
		});
		expect(report.rows.map((r) => [r.id, r.status])).toEqual([
			["repo-property-values", "ok"],
			["repo-capabilities-allowed", "ok"],
			["repo-labels", "ok"],
			["repo-security", "ok"],
			["issue-types", "skip"],
		]);
		expect(report.status).toBe("ok");
		expect(lines.at(-1)).toBe("4 ok, 0 fail, 1 skipped");
	});

	it("checks every group the config declares", async () => {
		const { report } = await run(
			loadedWith({
				description: "A demo",
				homepage: "https://demo.dev",
				repo: {
					defaultBranch: "alpha",
					protection: "balanced",
					topics: ["a", "b"],
					teams: ["maintainers"],
					properties: { lifecycle: "active" },
				},
			}),
			{}
		);
		expect(report.rows.map((r) => r.id)).toEqual([
			"repo-description",
			"repo-settings",
			"repo-topics",
			"repo-properties",
			"repo-property-values",
			"repo-capabilities-allowed",
			"repo-labels",
			"repo-teams",
			"repo-protection",
			"repo-security",
			"issue-types",
		]);
	});
});

const { allow_auto_merge: _omitted, ...withoutAutoMerge } = BALANCED_REPO_SETTINGS;

describe("doctor repo — description, settings and topics", () => {
	const declared = {
		description: "A demo",
		homepage: "https://demo.dev",
		repo: { defaultBranch: "alpha", protection: "balanced", topics: ["a", "b"] },
	};

	it("passes when everything matches, and an undeclared extra topic only matters when setup would remove it", async () => {
		const { report } = await run(loadedWith(declared), {
			getRepoInfo: async () => info(),
			listRulesets: async () => [{ id: 1, name: "holocron-default-branch", enforcement: "active" }],
			getRulesetDetail: async () => ({
				name: "holocron-default-branch",
				enforcement: "active",
				ruleTypes: ["deletion", "non_fast_forward", "pull_request"],
				requiredChecks: [],
			}),
			getProperties: async () => ({ holocron_branch_protection_level: "balanced" }),
			checkPropertyValues: async () => [],
			getOrgPropertyValues: async () => capabilityValues(),
			listLabels: async () => labels(),
			getSecurity: async () => ALL_ON,
		});
		expect(report.rows.map((r) => r.status)).toEqual([...Array(9).fill("ok"), "skip"]);
		expect(byId(report.rows, "repo-description").detail).toBe("2 of 2 match");
	});

	it("names a description that differs, a homepage that is unset, a setting off, a wrong branch and topic drift", async () => {
		const { report } = await run(loadedWith(declared), {
			getRepoInfo: async () =>
				info({
					description: "Old",
					homepage: null,
					defaultBranch: "main",
					topics: ["a", "z"],
					settings: { ...withoutAutoMerge, default_branch: "main", has_wiki: true },
				}),
			getProperties: async () => ({}),
			listLabels: async () => labels(),
			getSecurity: async () => ALL_ON,
			listRulesets: async () => [],
		});
		expect(byId(report.rows, "repo-description").problems).toEqual([
			'repository field description: declared "A demo", found "Old"',
			'repository field homepage: declared "https://demo.dev", found ""',
		]);
		expect(byId(report.rows, "repo-settings").problems).toEqual([
			"missing repository setting allow_auto_merge",
			"repository setting has_wiki: declared false, found true",
			'repository setting default_branch: declared "alpha", found "main"',
		]);
		expect(byId(report.rows, "repo-topics").problems).toEqual(["missing topic b", "unexpected topic z"]);
		expect(report.status).toBe("fail");
	});

	it("names a repository that still allows a merge commit or a rebase merge, and follows mergeMethods (#3348)", async () => {
		const wide = {
			getRepoInfo: async () =>
				info({ settings: { ...BALANCED_REPO_SETTINGS, allow_merge_commit: true, default_branch: "alpha" } }),
			getProperties: async () => ({}),
			listLabels: async () => labels(),
			getSecurity: async () => ALL_ON,
			listRulesets: async () => [],
		};
		const squash = await run(loadedWith({ repo: { protection: "balanced", defaultBranch: "alpha" } }), wide);
		expect(byId(squash.report.rows, "repo-settings").problems).toEqual([
			"repository setting allow_merge_commit: declared false, found true",
		]);
		const merge = await run(
			loadedWith({
				repo: {
					protection: "balanced",
					defaultBranch: "alpha",
					ruleset: { mergeMethods: ["squash", "merge"] },
				},
			}),
			wide
		);
		expect(byId(merge.report.rows, "repo-settings").problems).toEqual([]);
	});

	it("checks the default branch alone when there is no protection preset, and only the declared description", async () => {
		const { report } = await run(loadedWith({ description: "A demo", repo: { defaultBranch: "alpha" } }), {
			getRepoInfo: async () => info({ description: null, settings: { default_branch: "alpha" } }),
			listLabels: async () => labels(),
			getSecurity: async () => ALL_ON,
		});
		expect(byId(report.rows, "repo-settings")).toMatchObject({ status: "ok", detail: "1 of 1 match" });
		expect(byId(report.rows, "repo-description").problems).toEqual([
			'repository field description: declared "A demo", found ""',
		]);
	});

	it("takes the protection preset `none` as no settings to apply", async () => {
		const { report } = await run(loadedWith({ repo: { protection: "none" } }), {});
		expect(report.rows.map((r) => r.id)).toEqual([
			"repo-property-values",
			"repo-capabilities-allowed",
			"repo-labels",
			"repo-security",
			"issue-types",
		]);
	});
});

describe("doctor repo — custom properties", () => {
	const declared = {
		repo: {
			protection: "strict",
			properties: {
				lifecycle: "active",
				open_source: true,
				runtime_environment: "node",
				uses_external_packages: false,
			},
		},
	};

	it("compares each declared property as text, joining a multi-select, and ignores the ones it did not declare", async () => {
		const { report } = await run(loadedWith(declared), {
			getProperties: async () => ({
				holocron_branch_protection_level: ["strict"],
				lifecycle: "active",
				open_source: "false",
				runtime_environment: "node",
				monorepo: "true",
			}),
			listLabels: async () => labels(),
			getSecurity: async () => ALL_ON,
		});
		const row = byId(report.rows, "repo-properties");
		expect(row.problems).toEqual([
			'property open_source: declared "true", found "false"',
			"missing property uses_external_packages",
		]);
	});

	it("joins a multi-select value with commas", async () => {
		const { report } = await run(loadedWith({ repo: { properties: { lifecycle: "a,b" as never } } }), {
			getProperties: async () => ({ lifecycle: ["a", "b"] }),
			listLabels: async () => labels(),
			getSecurity: async () => ALL_ON,
		});
		expect(byId(report.rows, "repo-properties").status).toBe("ok");
	});
});

describe("doctor repo — custom property sync off or undefined by the organization", () => {
	it("skips the property rows, saying why, when the config turns sync off", async () => {
		const getProperties = vi.fn(async () => ({}));
		const { report } = await run(loadedWith({ repo: { properties: { sync: false } } }), {
			getProperties,
			checkPropertyValues: async () => ["boom"],
			getOrgPropertyValues: async () => ["x"],
			orgHasPropertyDefinitions: async () => true,
		});
		for (const id of ["repo-properties", "repo-property-values", "repo-capabilities-allowed"]) {
			expect(byId(report.rows, id)).toMatchObject({ status: "skip" });
			expect(byId(report.rows, id).detail).toContain("is off");
		}
		expect(getProperties).not.toHaveBeenCalled();
	});

	it("skips, naming the cause, when the organization defines no properties", async () => {
		const { report } = await run(loadedWith(declaredForOrg), {
			getProperties: async () => ({}),
			orgHasPropertyDefinitions: async () => false,
		});
		const row = byId(report.rows, "repo-properties");
		expect(row.status).toBe("skip");
		expect(row.detail).toContain("defines no custom properties");
	});

	it("still fails a declared value that differs when the organization defines properties", async () => {
		const { report } = await run(loadedWith(declaredForOrg), {
			getProperties: async () => ({}),
			orgHasPropertyDefinitions: async () => true,
		});
		expect(byId(report.rows, "repo-properties").status).toBe("fail");
	});
});

const declaredForOrg = { repo: { protection: "strict", properties: { lifecycle: "active" } } };

describe("doctor repo — custom property values the organization allows", () => {
	it("passes the capabilities the config wires, and the declared values, to the provider", async () => {
		const checkPropertyValues = vi.fn(async (_values: Record<string, string | string[]>) => []);
		const { report } = await run(
			loadedWith({
				providers: { source: "github", credentials: ["1password"] },
				credentials: { environment: "H" },
				repo: { properties: { lifecycle: "active" } },
			}),
			{ checkPropertyValues }
		);
		expect(checkPropertyValues).toHaveBeenCalledExactlyOnceWith({
			lifecycle: "active",
			holocron_capabilities: ["credentials", "source"],
		});
		expect(byId(report.rows, "repo-property-values")).toMatchObject({ status: "ok", detail: "2 of 2 match" });
	});

	it("names a capability the organization's property does not allow, and where to add it", async () => {
		const { report } = await run(loadedWith(), {
			checkPropertyValues: async () => [
				'holocron_capabilities has "credentials", which is not one of its allowed values (ci, source)',
			],
		});
		const row = byId(report.rows, "repo-property-values");
		expect(row.status).toBe("fail");
		expect(row.problems).toEqual([
			'holocron_capabilities has "credentials", which is not one of its allowed values (ci, source); add it in the organization\'s Settings, Custom properties',
		]);
		expect(report.status).toBe("fail");
	});

	it("skips, saying what the token needs, when the definitions cannot be read", async () => {
		const { report } = await run(loadedWith(), { checkPropertyValues: async () => undefined });
		const row = byId(report.rows, "repo-property-values");
		expect(row.status).toBe("skip");
		expect(row.detail).toContain("cannot be read with this token");
		expect(row.detail).toContain("Custom properties: read");
	});
});

describe("doctor repo — the organization's capability property", () => {
	const ID = "repo-capabilities-allowed";

	it("fails for each capability the CLI defines that the property does not allow, naming the command that adds it", async () => {
		const allowed = capabilityValues().filter((v) => v !== "projects" && v !== "tunnels");
		const { report } = await run(loadedWith(), { getOrgPropertyValues: async () => allowed });
		const row = byId(report.rows, ID);
		expect(row.status).toBe("fail");
		expect(row.problems).toEqual([
			'"projects" is not an allowed value of holocron_capabilities; run `holocron apply properties`',
			'"tunnels" is not an allowed value of holocron_capabilities; run `holocron apply properties`',
		]);
	});

	it("passes when every capability is allowed, and asks the provider about holocron_capabilities", async () => {
		const getOrgPropertyValues = vi.fn(async (_name: string) => [...capabilityValues(), "legacy"]);
		const { report } = await run(loadedWith(), { getOrgPropertyValues });
		expect(getOrgPropertyValues).toHaveBeenCalledWith("holocron_capabilities");
		expect(byId(report.rows, ID)).toMatchObject({
			status: "ok",
			detail: `${capabilityValues().length} of ${capabilityValues().length} match`,
		});
	});

	it("skips when the definition cannot be read", async () => {
		const { report } = await run(loadedWith(), { getOrgPropertyValues: async () => undefined });
		expect(byId(report.rows, ID)).toMatchObject({ status: "skip" });
	});
});

describe("doctor repo — labels and teams", () => {
	it("names a label that is missing, one that drifted, and a stale one setup would delete", async () => {
		const found = labels().filter((l) => l.name !== "bug");
		found[0] = { ...found[0]!, color: "000000" };
		found.push(
			{ name: "javascript", color: "f1e05a", description: "" },
			{ name: "mine", color: "fff", description: "" }
		);
		const { report } = await run(loadedWith(), { listLabels: async () => found, getSecurity: async () => ALL_ON });
		expect(byId(report.rows, "repo-labels").problems).toEqual([
			"missing label bug",
			`label ${found[0]!.name}: declared ${CANONICAL_LABELS[1]!.color} "${CANONICAL_LABELS[1]!.description}", found 000000 "${CANONICAL_LABELS[1]!.description}"`,
			"stale label javascript (setup removes it)",
		]);
	});

	describe("area labels", () => {
		const declared = { repo: { labels: { areas: { cli: ["cli/**"], docs: ["docs/**"] } } } };
		const area = (name: string): LabelDef => ({ name, color: "c5def5", description: "x" });

		it("adds no row for a repo that declares no areas", async () => {
			const { report } = await run(loadedWith(), {
				listLabels: async () => labels(),
				getSecurity: async () => ALL_ON,
			});
			expect(report.rows.map((r) => r.id)).not.toContain("repo-area-labels");
		});

		it("passes when every declared area has its label, whatever the case", async () => {
			const { report } = await run(loadedWith(declared), {
				listLabels: async () => [...labels(), area("area:cli"), area("Area:Docs")],
			});
			expect(byId(report.rows, "repo-area-labels")).toMatchObject({ status: "ok", detail: "2 of 2 match" });
		});

		it("fails a declared area with no label, naming setup", async () => {
			const { report } = await run(loadedWith(declared), {
				listLabels: async () => [...labels(), area("area:cli")],
			});
			expect(byId(report.rows, "repo-area-labels")).toMatchObject({
				status: "fail",
				detail: "1 problem(s)",
				problems: ["missing label area:docs (setup makes it)"],
			});
		});

		it("only notes an area label nobody declared, and still fails on a missing one", async () => {
			const ok = await run(loadedWith(declared), {
				listLabels: async () => [...labels(), area("area:cli"), area("area:docs"), area("area:old")],
			});
			expect(byId(ok.report.rows, "repo-area-labels")).toMatchObject({
				status: "ok",
				detail: "2 of 2 match; info: area:old is not declared in `repo.labels.areas`",
				problems: [],
			});
			const fail = await run(loadedWith(declared), { listLabels: async () => [...labels(), area("area:old")] });
			expect(byId(fail.report.rows, "repo-area-labels")).toMatchObject({
				status: "fail",
				detail: "2 problem(s); info: area:old is not declared in `repo.labels.areas`",
			});
		});

		it("never reports an area label as a canonical-label problem", async () => {
			const { report } = await run(loadedWith(declared), {
				listLabels: async () => [...labels(), area("area:cli"), area("area:docs")],
			});
			expect(byId(report.rows, "repo-labels").status).toBe("ok");
		});
	});

	describe("preview labels", () => {
		const declared = {
			tasks: [
				{ name: "deploy-preview", id: "deploy-preview-api", with: { label: "deploy-preview-api", app: "api" } },
				{ name: "deploy-preview", id: "deploy-preview-web", with: { label: "deploy-preview", app: "web" } },
			],
		};
		const preview = (name: string, description: string): LabelDef => ({ name, color: "fbca04", description });
		const api = preview("deploy-preview-api", "Deploys a preview of the pull request: api");
		const web = preview("deploy-preview", "Deploys a preview of the pull request: web");

		it("adds no row for a repo whose previews name no label", async () => {
			const { report } = await run(loadedWith(), {
				listLabels: async () => labels(),
				getSecurity: async () => ALL_ON,
			});
			expect(report.rows.map((r) => r.id)).not.toContain("repo-preview-labels");
		});

		it("passes when every named label exists, whatever the case", async () => {
			const { report } = await run(loadedWith(declared), {
				listLabels: async () => [...labels(), api, { ...web, name: "Deploy-Preview" }],
			});
			expect(byId(report.rows, "repo-preview-labels")).toMatchObject({ status: "ok", detail: "2 of 2 match" });
		});

		it("fails a named label that does not exist, naming setup", async () => {
			const { report } = await run(loadedWith(declared), { listLabels: async () => [...labels(), web] });
			expect(byId(report.rows, "repo-preview-labels")).toMatchObject({
				status: "fail",
				detail: "1 problem(s)",
				problems: ["missing label deploy-preview-api (setup makes it)"],
			});
		});

		it("only notes a description that drifted", async () => {
			const { report } = await run(loadedWith(declared), {
				listLabels: async () => [...labels(), api, preview("deploy-preview", "Opt in to Dependabot previews")],
			});
			const row = byId(report.rows, "repo-preview-labels");
			expect(row).toMatchObject({ status: "ok", problems: [] });
			expect(row.detail).toContain('info: deploy-preview has the description "Opt in to Dependabot previews"');
		});
	});

	describe("issue views", () => {
		const declared = {
			repo: {
				views: {
					blocked: { name: "Blocked", filter: "is:issue state:open is:blocked" },
					bad: { name: "Bad", filter: "is:issue nonsense:" },
				},
			},
		};
		const base = {
			listLabels: async () => labels(),
			getSecurity: async () => ALL_ON,
			getRepo: async () => ({ owner: "o", name: "r", defaultBranch: "alpha" }),
		};

		it("adds no row for a repo that declares no views", async () => {
			const { report } = await run(loadedWith(), base);
			expect(report.rows.some((r) => r.id.startsWith("repo-views"))).toBe(false);
		});

		it("gives each view an ok row with the match count and the search link, and never fails for it", async () => {
			const { report } = await run(loadedWith({ repo: { views: { blocked: declared.repo.views.blocked } } }), {
				...base,
				countIssues: async () => 5,
			});
			const row = byId(report.rows, "repo-views:blocked");
			expect(row.status).toBe("ok");
			expect(row.detail).toContain("5 issues match today");
			expect(row.detail).toContain("https://github.com/o/r/issues?q=is%3Aissue%20state%3Aopen%20is%3Ablocked");
			expect(row.detail).toContain("no API for saved views");
		});

		it("lists the settings to fill in and ends with the link, so no separator follows the URL", async () => {
			const view = {
				name: "Blocked",
				filter: "is:issue state:open is:blocked",
				icon: "alert",
				color: "red",
				visibility: "private" as const,
			};
			const { report } = await run(loadedWith({ repo: { views: { blocked: view } } }), {
				...base,
				countIssues: async () => 0,
			});
			const detail = byId(report.rows, "repo-views:blocked").detail ?? "";
			expect(detail).toContain("save it with: icon alert, color red, private");
			expect(detail).toMatch(/https:\/\/github\.com\/o\/r\/issues\?q=\S+$/);
		});

		it("says 1 issue in the singular", async () => {
			const { report } = await run(loadedWith({ repo: { views: { a: { name: "A", filter: "is:issue" } } } }), {
				...base,
				countIssues: async () => 1,
			});
			expect(byId(report.rows, "repo-views:a").detail).toContain("1 issue match today");
		});

		it("fails only a filter the search refuses (422), still with the link", async () => {
			const { report } = await run(loadedWith(declared), {
				...base,
				countIssues: async (q: string) => {
					if (q.includes("nonsense")) throw new ProviderApiError("Validation Failed", 422, "bad qualifier");
					return 0;
				},
			});
			expect(byId(report.rows, "repo-views:blocked").status).toBe("ok");
			const bad = byId(report.rows, "repo-views:bad");
			expect(bad.status).toBe("fail");
			expect(bad.problems[0]).toContain("refuses the filter");
			expect(bad.detail).toContain("https://github.com/o/r/issues?q=");
		});

		it("fails the row, not the run, for any other error from the search", async () => {
			const { report } = await run(loadedWith({ repo: { views: { a: { name: "A", filter: "is:issue" } } } }), {
				...base,
				countIssues: async () => {
					throw new ProviderApiError("boom", 500);
				},
			});
			expect(byId(report.rows, "repo-views:a").status).toBe("fail");
		});

		it("skips when the provider cannot count issues", async () => {
			const { report } = await run(loadedWith(declared), base);
			expect(byId(report.rows, "repo-views:blocked").status).toBe("skip");
		});
	});

	it("compares team permissions, with a bare slug meaning push", async () => {
		const { report } = await run(
			loadedWith({ repo: { teams: ["maintainers", { slug: "owners", permission: "admin" }, "ghosts"] } }),
			{
				listTeamAccess: async () => [
					{ slug: "maintainers", permission: "push" },
					{ slug: "owners", permission: "push" },
					{ slug: "extra", permission: "pull" },
				],
				listLabels: async () => labels(),
				getSecurity: async () => ALL_ON,
			}
		);
		expect(byId(report.rows, "repo-teams").problems).toEqual([
			'team owners: declared "admin", found "push"',
			"missing team ghosts",
		]);
	});

	describe("teams nothing declares", () => {
		const access = async () => [
			{ slug: "maintainers", permission: "push" },
			{ slug: "Org-Wide", permission: "pull" },
			{ slug: "extra", permission: "pull" },
		];
		const source = { listTeamAccess: access, listLabels: async () => labels(), getSecurity: async () => ALL_ON };

		it("notes a team with access that repo.teams does not list, and never fails for it", async () => {
			const { report } = await run(loadedWith({ repo: { teams: ["maintainers"] } }), source);
			expect(byId(report.rows, "repo-teams")).toMatchObject({
				status: "ok",
				detail: "1 of 1 match; info: 2 team(s) with access not in `repo.teams`: Org-Wide, extra",
				problems: [],
			});
		});

		it("leaves out a slug doctor.manualTeams names, ignoring case", async () => {
			const { report } = await run(
				loadedWith({ repo: { teams: ["maintainers"] }, doctor: { manualTeams: ["org-wide"] } }),
				source
			);
			expect(byId(report.rows, "repo-teams").detail).toBe(
				"1 of 1 match; info: 1 team(s) with access not in `repo.teams`: extra"
			);
		});

		it("adds no note when every team with access is declared or allowed", async () => {
			const { report } = await run(
				loadedWith({
					repo: { teams: ["maintainers"] },
					doctor: { manualTeams: ["Org-Wide", "extra"] },
				}),
				source
			);
			expect(byId(report.rows, "repo-teams").detail).toBe("1 of 1 match");
		});
	});
});

describe("doctor repo — the ci pin", () => {
	const RULESET = { id: 7, name: "holocron-default-branch", enforcement: "active" as const };
	const withPin = (ci?: Record<string, unknown>) =>
		loadedWith({ tasks: ["test:unit"], repo: { protection: "strict" }, ...(ci ? { ci } : {}) });
	const sourceWith = (requiredCheckSources?: Record<string, number>) => ({
		listLabels: async () => labels(),
		getSecurity: async () => ALL_ON,
		getProperties: async () => ({}),
		listRulesets: async () => [RULESET],
		getRulesetDetail: async () => ({
			name: RULESET.name,
			enforcement: "active",
			ruleTypes: [],
			requiredChecks: [],
			...(requiredCheckSources ? { requiredCheckSources } : {}),
		}),
	});
	const hosting = () => {
		const dir = mkdtempSync(join(tmpdir(), "doctor-pin-"));
		mkdirSync(join(dir, "ci"));
		writeFileSync(join(dir, "ci", "package.json"), JSON.stringify({ name: "@theholocron/ci" }));
		return dir;
	};

	it("is a skipped row that says the option is off when nothing is pinned", async () => {
		const { report } = await run(withPin(), sourceWith());
		expect(byId(report.rows, "repo-ci-pin")).toMatchObject({ status: "skip" });
		expect(byId(report.rows, "repo-ci-pin").detail).toMatch(/ci\.pin is off/);
	});

	it("is not a row at all outside a strict preset", async () => {
		const { report } = await run(loadedWith({ repo: { protection: "balanced" } }), sourceWith());
		expect(report.rows.map((r) => r.id)).not.toContain("repo-ci-pin");
	});

	it("fails when the pin is declared and the ruleset does not hold it, and passes when it does", async () => {
		const dir = hosting();
		const declared = withPin({ pin: { integrationId: 42 } });
		const missing = await run(declared, sourceWith(), dir);
		expect(byId(missing.report.rows, "repo-ci-pin").problems).toEqual([
			"ci / Required checks is not pinned (declared app 42; any app may satisfy it)",
		]);
		const other = await run(declared, sourceWith({ "ci / Required checks": 7 }), dir);
		expect(byId(other.report.rows, "repo-ci-pin").problems).toEqual([
			"ci / Required checks is pinned to app 7, declared app 42",
		]);
		const same = await run(declared, sourceWith({ "ci / Required checks": 42 }), dir);
		rmSync(dir, { recursive: true, force: true });
		expect(byId(same.report.rows, "repo-ci-pin").status).toBe("ok");
	});

	it("fails a pin the ruleset holds while the option is off", async () => {
		const { report } = await run(withPin(), sourceWith({ "ci / Required checks": 42 }));
		expect(byId(report.rows, "repo-ci-pin").problems).toEqual([
			"ci / Required checks is pinned to app 42 but ci.pin does not declare it",
		]);
	});

	it("fails when ci.pin is set but ci / Required checks is not a required check here", async () => {
		const { report } = await run(withPin({ pin: { integrationId: 42 } }), sourceWith());
		expect(byId(report.rows, "repo-ci-pin").problems[0]).toMatch(/not a required check/);
	});

	it("skips when the ruleset is missing or rulesets are not available", async () => {
		const gone = await run(withPin(), { ...sourceWith(), listRulesets: async () => [] });
		expect(byId(gone.report.rows, "repo-ci-pin").status).toBe("skip");
		const forbidden = await run(withPin(), {
			...sourceWith(),
			listRulesets: async () => {
				throw new ProviderApiError("no", 403);
			},
		});
		expect(byId(forbidden.report.rows, "repo-ci-pin").status).toBe("skip");
		const broken = await run(withPin(), {
			...sourceWith(),
			listRulesets: async () => {
				throw new ProviderApiError("boom", 500);
			},
		});
		expect(byId(broken.report.rows, "repo-ci-pin").status).toBe("fail");
	});
});

describe("doctor repo — branch protection", () => {
	const RULESET = { id: 7, name: "holocron-default-branch", enforcement: "active" as const };
	const base = { listLabels: async () => labels(), getSecurity: async () => ALL_ON };
	const strict = loadedWith({
		tasks: ["test:unit"],
		extraRequiredChecks: ["Extra / Check"],
		repo: { protection: "strict" },
	});

	it("says the ruleset is missing", async () => {
		const { report } = await run(loadedWith({ repo: { protection: "balanced" } }), {
			...base,
			getProperties: async () => ({}),
			getRulesetDetail: async () => {
				throw new Error("unreachable");
			},
			listRulesets: async () => [{ ...RULESET, name: "other" }],
		});
		expect(byId(report.rows, "repo-protection").problems).toEqual(["missing ruleset holocron-default-branch"]);
	});

	it("names a ruleset that is not active, lacks a rule or has the wrong required checks (strict)", async () => {
		const { report } = await run(strict, {
			...base,
			getProperties: async () => ({}),
			listRulesets: async () => [RULESET],
			getRulesetDetail: async () => ({
				name: RULESET.name,
				enforcement: "evaluate",
				ruleTypes: ["deletion", "pull_request"],
				requiredChecks: ["Stale / Check"],
			}),
		});
		const problems = byId(report.rows, "repo-protection").problems;
		expect(problems).toContain('ruleset enforcement: declared "active", found "evaluate"');
		expect(problems).toContain("missing ruleset rule non_fast_forward");
		expect(problems).toContain("missing ruleset rule required_status_checks");
		expect(problems).toContain(`missing required check ${DCO_CHECK}`);
		expect(problems).toContain("stale context Stale / Check (not in the derived required checks)");
	});

	it("expects only `ci / Required checks` and the DCO check in the repo that hosts the ci aggregate", async () => {
		const dir = mkdtempSync(join(tmpdir(), "doctor-aggregate-"));
		mkdirSync(join(dir, "ci"));
		writeFileSync(join(dir, "ci", "package.json"), JSON.stringify({ name: "@theholocron/ci" }));
		const { report } = await run(
			strict,
			{
				...base,
				getProperties: async () => ({}),
				listRulesets: async () => [RULESET],
				getRulesetDetail: async () => ({
					name: RULESET.name,
					enforcement: "active",
					ruleTypes: ["deletion", "non_fast_forward", "pull_request", "required_status_checks"],
					requiredChecks: [DCO_CHECK, "Test / Conclusion", "Extra / Check"],
				}),
			},
			dir
		);
		rmSync(dir, { recursive: true, force: true });
		const problems = byId(report.rows, "repo-protection").problems;
		expect(problems).toContain("missing required check ci / Required checks");
		expect(problems).toContain("stale context Test / Conclusion (not in the derived required checks)");
		expect(problems).toContain("stale context Extra / Check (not in the derived required checks)");
		expect(problems).not.toContain(`missing required check ${DCO_CHECK}`);
	});

	it("passes a strict ruleset whose rules and checks match what setup derives", async () => {
		let checks: string[] = [];
		const probe = await run(strict, {
			...base,
			getProperties: async () => ({}),
			listRulesets: async () => [RULESET],
			getRulesetDetail: async () => ({
				name: RULESET.name,
				enforcement: "active",
				ruleTypes: [],
				requiredChecks: [],
			}),
		});
		checks = byId(probe.report.rows, "repo-protection")
			.problems.filter((p) => p.startsWith("missing required check"))
			.map((p) => p.replace("missing required check ", ""));
		expect(checks).toContain(DCO_CHECK);
		const { report } = await run(strict, {
			...base,
			getProperties: async () => ({}),
			listRulesets: async () => [RULESET],
			getRulesetDetail: async () => ({
				name: RULESET.name,
				enforcement: "active",
				ruleTypes: ["deletion", "non_fast_forward", "pull_request", "required_status_checks"],
				requiredChecks: checks,
			}),
		});
		expect(byId(report.rows, "repo-protection").status).toBe("ok");
	});

	it("compares the ruleset with the list the repo writes down, and with nothing derived", async () => {
		const loaded = loadedWith({
			providers: { source: "github" },
			tasks: ["test:unit"],
			repo: { protection: "strict", requiredChecks: ["typecheck / Run typecheck", "format / Run prettier"] },
		});
		const importer = vi.fn(async () => {
			const source = () => ({
				providerName: "github",
				listLabels: async () => labels(),
				getSecurity: async () => ALL_ON,
				getProperties: async () => ({}),
				listRulesets: async () => [RULESET],
				getRulesetDetail: async () => ({
					name: RULESET.name,
					enforcement: "active",
					ruleTypes: ["deletion", "non_fast_forward", "pull_request", "required_status_checks"],
					requiredChecks: ["typecheck / Run typecheck", "Old / Check"],
				}),
			});
			return { createPlugin: () => ({ name: "github", capabilities: { source } }) } as unknown as Awaited<
				ReturnType<PluginImporter>
			>;
		});
		const report = await runDoctorRepo({
			loaded,
			context: { repoRoot: "/tmp/test" },
			loader: new PluginLoader(loaded.resolved, { repoRoot: "/tmp/test" }, importer as unknown as PluginImporter),
			print: () => {},
			logger: fakeLogger(),
		});
		const problems = byId(report.rows, "repo-protection").problems;
		expect(problems).toContain("missing required check format / Run prettier");
		expect(problems).toContain("stale context Old / Check (not in the derived required checks)");
		expect(problems).not.toContain(`missing required check ${DCO_CHECK}`);
	});

	it("requires the statuses a loaded coverage provider says are required", async () => {
		const loaded = loadedWith({
			providers: { source: "github", coverage: "codecov" },
			tasks: ["test:unit"],
			repo: { protection: "strict" },
		});
		const importer = vi.fn(async (pkg: string) => {
			const capability =
				pkg === "@theholocron/holocron-plugin-github"
					? {
							source: () => ({
								providerName: "github",
								listLabels: async () => labels(),
								getSecurity: async () => ALL_ON,
								getProperties: async () => ({}),
								listRulesets: async () => [RULESET],
								getRulesetDetail: async () => ({
									name: RULESET.name,
									enforcement: "active",
									ruleTypes: [],
									requiredChecks: [],
								}),
							}),
						}
					: {
							coverage: () => ({
								providerName: "codecov",
								key: "coverage",
								statusContexts: () => [{ name: "cov/patch", required: true }],
							}),
						};
			return { createPlugin: () => ({ name: pkg, capabilities: capability }) } as unknown as Awaited<
				ReturnType<PluginImporter>
			>;
		});
		const report = await runDoctorRepo({
			loaded,
			context: { repoRoot: "/tmp/test" },
			loader: new PluginLoader(loaded.resolved, { repoRoot: "/tmp/test" }, importer as unknown as PluginImporter),
			print: () => {},
			logger: fakeLogger(),
		});
		expect(byId(report.rows, "repo-protection").problems).toContain("missing required check cov/patch");
	});

	it("skips, with the reason, when the plan has no rulesets API, and fails on any other error", async () => {
		const forbidden = await run(loadedWith({ repo: { protection: "balanced" } }), {
			...base,
			getProperties: async () => ({}),
			getRulesetDetail: async () => RULESET,
			listRulesets: async () => {
				throw new ProviderApiError("Forbidden", 403);
			},
		});
		expect(byId(forbidden.report.rows, "repo-protection")).toMatchObject({
			status: "skip",
			detail: expect.stringContaining("not available on this plan"),
		});
		const broken = await run(loadedWith({ repo: { protection: "balanced" } }), {
			...base,
			getProperties: async () => ({}),
			getRulesetDetail: async () => RULESET,
			listRulesets: async () => {
				throw new ProviderApiError("Boom", 500);
			},
		});
		expect(byId(broken.report.rows, "repo-protection").status).toBe("fail");
	});
});

describe("doctor repo — security", () => {
	const base = { listLabels: async () => labels() };

	it("names a feature that is off, and expects CodeQL default setup off when an advanced workflow replaces it", async () => {
		const { report } = await run(loadedWith({ tasks: ["scan:code"] }), {
			...base,
			getSecurity: async () => ({ ...ALL_ON, vulnerabilityAlerts: false }),
		});
		expect(byId(report.rows, "repo-security").problems).toEqual([
			"security setting vulnerabilityAlerts: declared on, found off",
			expect.stringContaining("CodeQL default setup is on next to the `scan:code` workflow"),
		]);
	});

	it("does not count a feature the provider did not report", async () => {
		const { report } = await run(loadedWith({ tasks: [{ name: "build" }] }), {
			...base,
			getSecurity: async () => ({ vulnerabilityAlerts: true }),
		});
		expect(byId(report.rows, "repo-security")).toMatchObject({ status: "ok", detail: "1 of 1 match" });
	});

	it("skips when the provider reported none of them", async () => {
		const { report } = await run(loadedWith(), { ...base, getSecurity: async () => ({}) });
		expect(byId(report.rows, "repo-security")).toMatchObject({
			status: "skip",
			detail: "the provider reported none of the security settings",
		});
	});
});

describe("doctor repo — what cannot be read", () => {
	it("prints to the console, loads its own plugins and logs with the default logger when not told otherwise", async () => {
		const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
		const loaded = loadedWith({ providers: {} });
		const report = await runDoctorRepo({ loaded, context: { repoRoot: "/tmp/test" } });
		expect(report.status).toBe("skip");
		expect(log).toHaveBeenCalled();
		log.mockRestore();
	});

	it("checks only the homepage when only a homepage is declared, and only the description when only that is", async () => {
		const source = {
			getRepoInfo: async () => info(),
			listLabels: async () => labels(),
			getSecurity: async () => ALL_ON,
		};
		const home = await run(loadedWith({ homepage: "https://demo.dev" }), source);
		expect(byId(home.report.rows, "repo-description").detail).toBe("1 of 1 match");
		const desc = await run(loadedWith({ description: "A demo" }), source);
		expect(byId(desc.report.rows, "repo-description").detail).toBe("1 of 1 match");
	});

	it("checks the balanced settings alone when no default branch is declared, and a strict ruleset without extra checks", async () => {
		const { report } = await run(loadedWith({ repo: { protection: "strict" } }), {
			getRepoInfo: async () => info(),
			getProperties: async () => ({ holocron_branch_protection_level: "strict" }),
			listRulesets: async () => [{ id: 1, name: "holocron-default-branch", enforcement: "active" }],
			getRulesetDetail: async () => ({
				name: "holocron-default-branch",
				enforcement: "active",
				ruleTypes: ["deletion", "non_fast_forward", "pull_request"],
				requiredChecks: [],
			}),
			listLabels: async () => labels(),
			getSecurity: async () => ALL_ON,
		});
		expect(byId(report.rows, "repo-settings").detail).toBe(
			`${Object.keys(BALANCED_REPO_SETTINGS).length} of ${Object.keys(BALANCED_REPO_SETTINGS).length} match`
		);
		expect(byId(report.rows, "repo-protection").problems).toEqual([
			"missing ruleset rule required_status_checks",
			`missing required check ${DCO_CHECK}`,
		]);
	});

	it("skips every row with the reason when there is no source provider", async () => {
		const { report, lines } = await run(loadedWith({ providers: {} }), null);
		expect(report.status).toBe("skip");
		expect(report.rows.every((r) => r.status === "skip")).toBe(true);
		expect(report.rows.filter((r) => r.id !== "issue-types").every((r) => r.detail.includes("source"))).toBe(true);
		expect(report.reason).toContain("source");
		expect(lines.at(-1)).toBe("0 ok, 0 fail, 5 skipped");
	});

	it("adds the Prettier row when the checkout has a package.json, with or without a provider", async () => {
		const root = mkdtempSync(join(tmpdir(), "doctor-prettier-"));
		try {
			writeFileSync(join(root, "package.json"), '{ "name": "demo" }');
			const { report } = await run(loadedWith({ providers: {} }), null, root);
			expect(report.rows.find((r) => r.id === "repo-prettier-config")?.detail).toMatch(
				/^warning: no Prettier config/
			);
			expect(report.status).toBe("ok");
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	it("skips a row whose read method the provider lacks, without hiding the rows it can read", async () => {
		const { report } = await run(loadedWith({ repo: { topics: ["a"] } }), { getSecurity: async () => ALL_ON });
		expect(report.rows.map((r) => [r.id, r.status, r.detail])).toEqual([
			["repo-topics", "skip", "provider does not implement getRepoInfo"],
			["repo-property-values", "skip", "provider does not implement checkPropertyValues"],
			["repo-capabilities-allowed", "skip", "provider does not implement getOrgPropertyValues"],
			["repo-labels", "skip", "provider does not implement listLabels"],
			["repo-security", "ok", "6 of 6 match"],
			["issue-types", "skip", "no `issueTypes` declared in the org area"],
		]);
		expect(report.status).toBe("ok");
	});

	it("skips a row when the token is missing, and fails one for any other error", async () => {
		const { report } = await run(loadedWith({ repo: { teams: ["a"] } }), {
			listTeamAccess: async () => {
				throw new MissingTokenError("needs the org token");
			},
			listLabels: async () => {
				throw new Error("boom");
			},
			getSecurity: async () => ALL_ON,
		});
		expect(byId(report.rows, "repo-teams")).toMatchObject({ status: "skip", detail: "needs the org token" });
		expect(byId(report.rows, "repo-labels")).toMatchObject({ status: "fail", detail: "boom" });
		expect(report.status).toBe("fail");
	});
});

describe("doctor repo — issue Types", () => {
	it("reads the organization's Types through the issues provider and adds the issue-types row", async () => {
		const loaded = loadedWith({
			providers: { source: "github", issues: "github" },
			issueTypes: [{ name: "Bug" }, { name: "Epic" }],
		});
		const importer = vi.fn(async () => ({
			createPlugin: () => ({
				name: "gh",
				capabilities: {
					source: () => ({ providerName: "github" }),
					issues: () => ({
						providerName: "github",
						listTypes: async () => [{ id: 1, name: "Bug", enabled: true }],
					}),
				},
			}),
		})) as unknown as PluginImporter;
		const loader = new PluginLoader(loaded.resolved, { repoRoot: "/tmp/test" }, importer);
		const report = await runDoctorRepo({
			loaded,
			context: { repoRoot: "/tmp/test" },
			loader,
			print: () => {},
			logger: fakeLogger(),
		});
		const row = byId(report.rows, "issue-types");
		expect(row.status).toBe("fail");
		expect(row.problems[0]).toContain("Epic");
	});
});

describe("doctor repo — protected branches", () => {
	const DEFAULT = { id: 7, name: "holocron-default-branch", enforcement: "active" as const };
	const ALPHA = { id: 8, name: "holocron-branch-alpha", enforcement: "active" as const };
	const balanced = loadedWith({ repo: { protection: "balanced", protectedBranches: ["alpha"] } });
	const RULES = ["deletion", "non_fast_forward", "pull_request"];
	const sourceWith = (detail: Record<string, unknown>, rulesets: unknown[] = [DEFAULT, ALPHA]) => ({
		listLabels: async () => labels(),
		getSecurity: async () => ALL_ON,
		getProperties: async () => ({}),
		listRulesets: async () => rulesets,
		getRulesetDetail: async (id: number) =>
			id === ALPHA.id
				? {
						name: ALPHA.name,
						enforcement: "active",
						ruleTypes: RULES,
						requiredChecks: [],
						includes: ["refs/heads/alpha"],
						...detail,
					}
				: { name: DEFAULT.name, enforcement: "active", ruleTypes: RULES, requiredChecks: [] },
	});
	const row = (report: { rows: CheckRow[] }) => byId(report.rows, "repo-protected-branch-alpha");

	it("is no row without the list or without a protection preset", async () => {
		const none = await run(loadedWith({ repo: { protection: "balanced" } }), sourceWith({}));
		expect(none.report.rows.map((r) => r.id).join()).not.toContain("protected-branch");
		const noPreset = await run(loadedWith({ repo: { protectedBranches: ["alpha"] } }), sourceWith({}));
		expect(noPreset.report.rows.map((r) => r.id).join()).not.toContain("protected-branch");
	});

	it("passes when the ruleset is what setup writes", async () => {
		const { report } = await run(balanced, sourceWith({}));
		expect(row(report).status).toBe("ok");
	});

	it("passes when the provider does not report the refs", async () => {
		const { report } = await run(balanced, sourceWith({ includes: undefined }));
		expect(row(report).status).toBe("ok");
	});

	it("says the ruleset is missing", async () => {
		const { report } = await run(balanced, sourceWith({}, [DEFAULT]));
		expect(row(report).problems).toEqual(["missing ruleset holocron-branch-alpha"]);
	});

	it("names a ruleset that is not active, aims at another branch or lacks a rule", async () => {
		const { report } = await run(
			balanced,
			sourceWith({ enforcement: "evaluate", ruleTypes: ["deletion"], includes: ["~DEFAULT_BRANCH"] })
		);
		const problems = row(report).problems;
		expect(problems).toContain('ruleset enforcement: declared "active", found "evaluate"');
		expect(problems).toContain(
			"ruleset holocron-branch-alpha applies to ~DEFAULT_BRANCH, expected refs/heads/alpha"
		);
		expect(problems).toContain("missing ruleset rule non_fast_forward");
		const empty = await run(balanced, sourceWith({ includes: [] }));
		expect(row(empty.report).problems[0]).toMatch(/applies to no branch/);
	});

	it("compares the required checks and the pins of a strict preset", async () => {
		const dir = mkdtempSync(join(tmpdir(), "doctor-protected-"));
		mkdirSync(join(dir, "ci"));
		writeFileSync(join(dir, "ci", "package.json"), JSON.stringify({ name: "@theholocron/ci" }));
		const strict = loadedWith({
			tasks: ["test:unit"],
			ci: { pin: { integrationId: 42 } },
			repo: { protection: "strict", protectedBranches: ["alpha"] },
		});
		const { report } = await run(strict, sourceWith({ requiredChecks: ["Old / Check"] }), dir);
		rmSync(dir, { recursive: true, force: true });
		const problems = row(report).problems;
		expect(problems).toContain("missing ruleset rule required_status_checks");
		expect(problems).toContain("stale context Old / Check (not in the derived required checks)");
		expect(problems).toContain("ci / Required checks is not pinned (declared app 42; any app may satisfy it)");
	});

	it("passes a pin the ruleset holds, and names a second ref or another branch's ref", async () => {
		const dir = mkdtempSync(join(tmpdir(), "doctor-protected-pin-"));
		mkdirSync(join(dir, "ci"));
		writeFileSync(join(dir, "ci", "package.json"), JSON.stringify({ name: "@theholocron/ci" }));
		const strict = loadedWith({
			tasks: ["test:unit"],
			ci: { pin: { integrationId: 42 } },
			repo: { protection: "strict", protectedBranches: ["alpha"] },
		});
		const required = [DCO_CHECK, "ci / Required checks"];
		const full = {
			ruleTypes: [...RULES, "required_status_checks"],
			requiredChecks: required,
			requiredCheckSources: { "ci / Required checks": 42 },
		};
		const { report } = await run(
			strict,
			sourceWith({ ...full, includes: ["refs/heads/alpha", "refs/heads/next"] }),
			dir
		);
		rmSync(dir, { recursive: true, force: true });
		expect(row(report).problems).toEqual([
			"ruleset holocron-branch-alpha applies to refs/heads/alpha, refs/heads/next, expected refs/heads/alpha",
		]);
		const other = await run(balanced, sourceWith({ includes: ["refs/heads/next"] }));
		expect(row(other.report).problems[0]).toMatch(/applies to refs\/heads\/next/);
	});

	it("skips when rulesets are not available and fails on another error", async () => {
		const forbidden = await run(balanced, {
			...sourceWith({}),
			listRulesets: async () => {
				throw new ProviderApiError("no", 403);
			},
		});
		expect(row(forbidden.report).status).toBe("skip");
		const broken = await run(balanced, {
			...sourceWith({}),
			listRulesets: async () => {
				throw new ProviderApiError("boom", 500);
			},
		});
		expect(row(broken.report).status).toBe("fail");
	});
});

describe("doctor repo — the ruleset's settings (#3293)", () => {
	const RULESET = { id: 7, name: "holocron-default-branch", enforcement: "active" as const };
	const live = {
		name: RULESET.name,
		enforcement: "active" as const,
		ruleTypes: ["deletion", "non_fast_forward", "pull_request"],
		requiredChecks: [],
		pullRequest: {
			requireExtraApprovalForUnattributedChanges: true,
			dismissalRestriction: { enabled: false, allowedActors: [] },
		},
		bypassActors: [{ actorId: 4, actorType: "RepositoryRole", bypassMode: "always" }],
	};
	const source = {
		listLabels: async () => labels(),
		getSecurity: async () => ALL_ON,
		getProperties: async () => ({}),
		listRulesets: async () => [RULESET],
		getRulesetDetail: async () => live,
	};

	it("names the settings that differ from the defaults", async () => {
		const { report } = await run(loadedWith({ repo: { protection: "balanced" } }), source);
		const problems = byId(report.rows, "repo-protection").problems;
		expect(problems).toContain("ruleset requireExtraApprovalForUnattributedChanges is true, declared false");
		expect(problems.some((p) => p.includes("dismissalRestriction") && p.includes("does not declare"))).toBe(true);
	});

	it("names a ruleset that allows more merge methods than declared, and passes once it declares them (#3348)", async () => {
		const open = {
			...live,
			pullRequest: { ...live.pullRequest, allowedMergeMethods: ["merge", "squash", "rebase"] },
		};
		const wide = { ...source, getRulesetDetail: async () => open };
		const { report } = await run(loadedWith({ repo: { protection: "balanced" } }), wide);
		expect(byId(report.rows, "repo-protection").problems).toContain(
			"ruleset allowed merge methods are merge, rebase, squash, declared squash"
		);
		const { report: declared } = await run(
			loadedWith({
				repo: {
					protection: "balanced",
					ruleset: {
						mergeMethods: ["merge", "squash", "rebase"],
						requireExtraApprovalForUnattributedChanges: true,
						dismissalRestriction: { enabled: false, allowedActors: [] },
					},
				},
			}),
			wide
		);
		expect(byId(declared.rows, "repo-protection").problems).toEqual([]);
	});

	it("passes once the repo declares what it has", async () => {
		const { report } = await run(
			loadedWith({
				repo: {
					protection: "balanced",
					ruleset: {
						requireExtraApprovalForUnattributedChanges: true,
						dismissalRestriction: { enabled: false, allowedActors: [] },
					},
				},
			}),
			source
		);
		expect(byId(report.rows, "repo-protection").problems).toEqual([]);
		expect(byId(report.rows, "repo-protection").status).toBe("ok");
	});
});
