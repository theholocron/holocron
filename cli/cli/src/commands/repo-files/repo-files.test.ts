import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../config/index.js";
import { getLogger } from "../../observability/logger/index.js";
import { ACTIONLINT_CONFIG, ACTIONLINT_CONFIG_PATH } from "./generate-actionlint-files.js";
import { generateConfigFiles } from "./generate-config-files.js";
import { generateRepoFiles } from "./generate-repo-files.js";
import { generateTurboFiles } from "./generate-turbo-files.js";
import { generateWorkflowFiles } from "./generate-workflow-files.js";
import { hooksEnabled } from "./hooks-enabled.js";

vi.mock("@theholocron/astromech", async (importOriginal) => {
	const real = await importOriginal<typeof import("@theholocron/astromech")>();
	return {
		...real,
	};
});

let root: string;

function loadedFrom(raw: Partial<Parameters<typeof resolveConfig>[0]>): LoadedConfig {
	return {
		resolved: resolveConfig({ ...raw, providers: raw.providers ?? {} } as Parameters<typeof resolveConfig>[0]),
		filepath: join(root, "holocron.config.json"),
	};
}

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "repo-files-"));
	mkdirSync(join(root, ".git"));
});
afterEach(() => {
	rmSync(root, { recursive: true, force: true });
});

describe("hooksEnabled", () => {
	it("takes the flag first, then config.hooks, then protection: strict", () => {
		const strict = loadedFrom({ name: "x", repo: { protection: "strict" } });
		expect(hooksEnabled({ loaded: strict })).toBe(true);
		expect(hooksEnabled({ loaded: strict, hooks: false })).toBe(false);
		expect(hooksEnabled({ loaded: loadedFrom({ name: "x" }) })).toBe(false);
		expect(hooksEnabled({ loaded: loadedFrom({ name: "x", hooks: true }) })).toBe(true);
		expect(hooksEnabled({ loaded: loadedFrom({ name: "x", hooks: { prePush: false } }) })).toBe(false);
		expect(hooksEnabled({ loaded: loadedFrom({ name: "x", hooks: { prePush: true } }) })).toBe(true);
	});
});

describe("generateConfigFiles", () => {
	it("generates the lint, editor and hook files, and skips the hooks when they are off", async () => {
		const entries = generateConfigFiles({ loaded: loadedFrom({ name: "x" }), repoRoot: root });
		const steps = entries.map((e) => e.step);
		expect(steps).toContain("write .yamllint.yml");
		expect(steps).not.toContain("write .alexrc.json");
		expect(steps).not.toContain("write .alexignore");
		expect(steps).toContain("write .husky/commit-msg");
		expect(steps).not.toContain("write .github/labeler.yml");
		expect(entries.find((e) => e.step === "write .husky/pre-push")).toMatchObject({
			kind: "skip",
			message: "git hooks disabled",
		});
		expect(entries.find((e) => e.step === "write coverage config")).toMatchObject({
			kind: "skip",
			message: "no coverage provider configured",
		});
	});

	it("writes the hooks and the labeler when they apply, and no DCO config (#1044)", async () => {
		const loaded = loadedFrom({ name: "x", tasks: ["label"], repo: { protection: "strict" } });
		const entries = generateConfigFiles({ loaded, repoRoot: root, logger: getLogger() });
		const file = (path: string) => entries.find((e) => e.kind === "file" && e.path === path);
		expect(file(".github/labeler.yml")).toBeDefined();
		expect(file(".github/dependabot.yml")).toBeDefined();
		expect(file(".github/dco.yml")).toBeUndefined();
		expect(file(".husky/pre-push")).toMatchObject({ note: expect.stringContaining("holocron run ci") });
		expect(file(".husky/pre-commit")).toBeDefined();
	});

	it("watches the workflow sources in Dependabot only in a repo that hosts the reusables", async () => {
		const loaded = loadedFrom({ name: "x", repo: { protection: "strict" } });
		const dependabot = async () => {
			const entries = generateConfigFiles({ loaded, repoRoot: root, logger: getLogger() });
			return entries.find((e) => e.kind === "file" && e.path === ".github/dependabot.yml");
		};
		expect(await dependabot()).toMatchObject({ content: expect.not.stringContaining("/ci/workflows") });

		mkdirSync(join(root, "ci"), { recursive: true });
		writeFileSync(join(root, "ci", "package.json"), JSON.stringify({ name: "@theholocron/ci" }));
		expect(await dependabot()).toMatchObject({ content: expect.stringContaining("- /ci/actions/*") });
	});

	it("leaves the Dependabot file out for protection: none", async () => {
		const entries = generateConfigFiles({
			loaded: loadedFrom({ name: "x", repo: { protection: "none" } }),
			repoRoot: root,
		});
		expect(entries.map((e) => e.step)).not.toContain("write .github/dco.yml");
	});

	describe("CircleCI config", () => {
		it("is not written unless ci.circleci opts in, so a repo's generated files do not change", () => {
			const loaded = loadedFrom({ name: "x", tasks: ["typecheck"] });
			expect(generateConfigFiles({ loaded, repoRoot: root }).map((e) => e.step)).not.toContain(
				"write .circleci/config.yml"
			);
		});

		it("is written from the manifest, with the pnpm version of package.json", () => {
			writeFileSync(join(root, "package.json"), JSON.stringify({ packageManager: "pnpm@10.34.4+sha512.abc" }));
			const loaded = loadedFrom({ name: "x", tasks: ["typecheck"], ci: { circleci: {} } });
			const entry = generateConfigFiles({ loaded, repoRoot: root }).find(
				(e) => e.step === "write .circleci/config.yml"
			);
			expect(entry).toMatchObject({ kind: "file", path: ".circleci/config.yml" });
			const content = (entry as { content: string }).content;
			expect(content).toContain("pnpm exec holocron run typecheck");
			expect(content).toContain("npm install --global pnpm@10.34.4");
		});

		it("writes the continuation beside the setup config for side-by-side, and nowhere else", () => {
			const files = (mode: "fallback" | "side-by-side" | "primary") =>
				generateConfigFiles({
					loaded: loadedFrom({ name: "x", tasks: ["typecheck"], ci: { circleci: { mode } } }),
					repoRoot: root,
				}).flatMap((e) => (e.kind === "file" && e.path.startsWith(".circleci/") ? [e.path] : []));
			expect(files("side-by-side")).toEqual([".circleci/config.yml", ".circleci/continue.yml"]);
			expect(files("fallback")).toEqual([".circleci/config.yml"]);
			expect(files("primary")).toEqual([".circleci/config.yml"]);
		});

		it("comes from generateRepoFiles too, so setup and the generated check see it", async () => {
			const loaded = loadedFrom({ name: "x", tasks: ["typecheck"], ci: { circleci: { mode: "primary" } } });
			const entries = await generateRepoFiles({ loaded, repoRoot: root, logger: getLogger() });
			expect(entries.filter((e) => e.kind === "file" && e.path === ".circleci/config.yml")).toHaveLength(1);
		});
	});

	describe("with a coverage provider's config files", () => {
		const files = () => ({ "codecov.yml": "flags: []\n" });
		const tasks = ["test:unit"];

		it("writes what the provider makes, by its path", () => {
			const entries = generateConfigFiles({
				loaded: loadedFrom({ name: "x", tasks }),
				repoRoot: root,
				coverageConfigFiles: files,
			});
			expect(entries.find((e) => e.step === "write codecov.yml")).toMatchObject({
				kind: "file",
				path: "codecov.yml",
				content: "flags: []\n",
			});
			expect(entries.map((e) => e.step)).not.toContain("write coverage config");
		});

		it("writes no new file for a repo with no test workflow, but keeps one that is there up to date", () => {
			const loaded = loadedFrom({ name: "x" });
			const without = generateConfigFiles({ loaded, repoRoot: root, coverageConfigFiles: files });
			expect(without.find((e) => e.step === "write codecov.yml")).toMatchObject({
				kind: "skip",
				message: "no test workflow configured",
			});
			writeFileSync(join(root, "codecov.yml"), "comment: false\n");
			const present = generateConfigFiles({ loaded, repoRoot: root, coverageConfigFiles: files });
			expect(present.find((e) => e.step === "write codecov.yml")).toMatchObject({ kind: "file" });
		});

		it("reports a provider that throws as a failed step", () => {
			const entries = generateConfigFiles({
				loaded: loadedFrom({ name: "x", tasks }),
				repoRoot: root,
				coverageConfigFiles: () => {
					throw new Error("cannot merge codecov.yml");
				},
			});
			expect(entries.find((e) => e.step === "write coverage config")).toMatchObject({
				kind: "error",
				message: "cannot merge codecov.yml",
			});
		});
	});
});

describe("generateWorkflowFiles", () => {
	it("is empty without tasks, skips a task with no template and names the preview", () => {
		expect(generateWorkflowFiles({ loaded: loadedFrom({ name: "x" }), repoRoot: root })).toEqual([]);

		const entries = generateWorkflowFiles({
			loaded: loadedFrom({ name: "x", tasks: ["mark-stale", "no.such.task"] }),
			repoRoot: root,
			logger: getLogger(),
		});
		expect(entries[0]).toMatchObject({
			kind: "file",
			path: ".github/workflows/mark-stale.yml",
			step: "write workflow mark-stale",
			syncStep: "sync workflow mark-stale",
			workflow: { task: "mark-stale", filename: "mark-stale.yml" },
		});
		expect(entries[1]).toMatchObject({
			kind: "skip",
			message: 'unknown workflow "no.such.task" — no template available',
		});
	});
});

describe("generateWorkflowFiles writes the notifications workflow (#1579)", () => {
	const notifications = (raw: Parameters<typeof loadedFrom>[0]) =>
		generateWorkflowFiles({ loaded: loadedFrom(raw), repoRoot: root, logger: getLogger() }).find(
			(entry) => entry.kind === "file" && entry.path === ".github/workflows/platform.notifications.yml"
		);
	const watched = (entry: ReturnType<typeof notifications>) =>
		entry?.kind === "file"
			? (entry.content.match(/ {4}workflows:\n((?: {6}- .*\n)+) {4}types:/)?.[1] ?? "")
					.split("\n")
					.filter(Boolean)
					.map((line) => line.replace(/^ {6}- /, ""))
			: [];

	it("watches the workflow of each task by default and carries the generated header and package marker", () => {
		const entry = notifications({ name: "x", tasks: ["mark-stale", "test:unit"] });
		expect(entry).toMatchObject({
			kind: "file",
			step: "write workflow notifications",
			syncStep: "sync workflow notifications",
			workflow: { task: "notifications", filename: "platform.notifications.yml" },
		});
		expect(watched(entry)).toEqual(["mark-stale", "test:unit"]);
		const content = (entry as { content: string }).content;
		expect(content).toMatch(/^# AUTO-GENERATED/);
		expect(content).toContain("# Source package: .");
	});

	it("watches the names notifications.workflows lists instead of the tasks", () => {
		const entry = notifications({
			name: "x",
			tasks: ["mark-stale"],
			notifications: { workflows: ["deploy-sentinel", "release"] },
		});
		expect(watched(entry)).toEqual(["deploy-sentinel", "release"]);
	});

	it("writes none with notifications.workflow false, with no tasks, or with only a task that has no workflow of its own", () => {
		expect(notifications({ name: "x", tasks: ["mark-stale"], notifications: { workflow: false } })).toBeUndefined();
		expect(notifications({ name: "x" })).toBeUndefined();
		expect(notifications({ name: "x", tasks: ["format"] })).toBeUndefined();
	});

	it("is written by the root config only, not by a package's own config", () => {
		mkdirSync(join(root, "apps", "web"), { recursive: true });
		const entries = generateWorkflowFiles({
			loaded: {
				...loadedFrom({ name: "x", tasks: ["mark-stale"] }),
				filepath: join(root, "apps", "web", "holocron.config.json"),
			},
			repoRoot: root,
			logger: getLogger(),
		});
		expect(
			entries.some((entry) => entry.kind === "file" && entry.path.endsWith("platform.notifications.yml"))
		).toBe(false);
	});
});

describe("generateWorkflowFiles in the repo that hosts the reusables", () => {
	function host(name = "@theholocron/ci") {
		mkdirSync(join(root, "ci"));
		writeFileSync(join(root, "ci", "package.json"), JSON.stringify({ name }));
	}
	const generate = () =>
		generateWorkflowFiles({
			loaded: loadedFrom({
				name: "x",
				tasks: ["mark-stale", "test:unit"],
				notifications: { workflow: false },
			}),
			repoRoot: root,
			logger: getLogger(),
		});

	it("names the callers ci.<name>.yml and has them call the reusable in the same checkout", () => {
		host();
		const callers = generate().filter(
			(entry) => entry.kind === "file" && entry.path.includes("/ci.") && entry.step.startsWith("write workflow")
		);
		expect(callers.map((entry) => entry.kind === "file" && entry.workflow.filename)).toEqual([
			"ci.mark-stale.yml",
			"ci.test-unit.yml",
		]);
		const stale = callers[0]!;
		if (stale.kind !== "file") throw new Error("expected a file");
		expect(stale.path).toBe(".github/workflows/ci.mark-stale.yml");
		expect(stale.content).toContain("    uses: ./.github/workflows/mark-stale.yml\n");
		expect(stale.content).not.toContain("theholocron/.github/.github/workflows");
		expect(stale.workflow).toEqual({ task: "mark-stale", filename: "ci.mark-stale.yml" });
		// the workflow, the job and the file are all named for the task id
		expect(stale.content).toMatch(/^name: mark-stale$/m);
		expect(stale.content).toMatch(/^ {2}mark-stale:\n {4}name: mark-stale$/m);
		const unit = callers[1]!;
		if (unit.kind !== "file") throw new Error("expected a file");
		expect(unit.content).toMatch(/^name: test:unit$/m);
		expect(unit.content).toMatch(/^ {2}test-unit:\n {4}name: test:unit$/m);
		expect(unit.content).toContain("    uses: ./.github/workflows/test-unit.yml\n");
	});

	it("writes each reusable that only runs when called, under its own name, from ci/workflows", () => {
		host();
		const reusables = generate().filter(
			(entry) => entry.kind === "file" && entry.step.startsWith("write reusable")
		);
		const names = reusables.map((entry) => (entry.kind === "file" ? entry.path : ""));
		expect(names.length).toBeGreaterThan(25);
		expect(names).toContain(".github/workflows/mark-stale.yml");
		expect(names).toContain(".github/workflows/test-unit.yml");
		expect(names.filter((name) => /workflows\/[\w-]+\.[\w-]+\.yml$/.test(name))).toEqual([]);
		for (const unlisted of ["tag", "sync-dispatch"]) {
			expect(names).not.toContain(`.github/workflows/${unlisted}.yml`);
		}
		const stale = reusables.find((entry) => entry.kind === "file" && entry.path.endsWith("/mark-stale.yml"));
		if (!stale || stale.kind !== "file") throw new Error("expected stale");
		expect(stale.content).toMatch(/^# Source: {2}theholocron\/holocron · ci\/workflows\/mark-stale\.yml$/m);
		expect(stale.content).toContain("# Source package: .\n");
		expect(stale.content).toMatch(/^on: # yamllint disable-line rule:truthy\n {2}workflow_call:/m);
		expect(stale.workflow).toEqual({ task: "mark-stale", filename: "mark-stale.yml" });
		// a leaf of a suite is generated from its folder: `test:unit` is `ci/workflows/test/unit.yml`
		const unit = reusables.find((entry) => entry.kind === "file" && entry.path.endsWith("/test-unit.yml"));
		if (!unit || unit.kind !== "file") throw new Error("expected test-unit");
		expect(unit.content).toMatch(/^# Source: {2}theholocron\/holocron · ci\/workflows\/test\/unit\.yml$/m);
		expect(unit.workflow).toEqual({ task: "test:unit", filename: "test-unit.yml" });
	});

	describe("the ci aggregate caller", () => {
		const aggregate = () =>
			generateWorkflowFiles({
				loaded: loadedFrom({
					name: "x",
					tasks: ["mark-stale", { name: "typecheck", required: true }],
					extraRequiredChecks: ["codecov/patch", "Generated files / Check"],
				}),
				repoRoot: root,
				logger: getLogger(),
			});

		it("is written as ci.ci.yml, calling the reusable in the same checkout, with what the manifest requires", () => {
			host();
			const entry = aggregate().find((e) => e.kind === "file" && e.path === ".github/workflows/ci.ci.yml");
			if (!entry || entry.kind !== "file") throw new Error("expected ci.ci.yml");
			expect(entry.workflow).toEqual({ task: "ci", filename: "ci.ci.yml" });
			expect(entry.step).toBe("write workflow ci");
			expect(entry.syncStep).toBe("sync workflow ci");
			expect(entry.content).toContain("# Source package: .\n");
			expect(entry.content).toContain("    uses: ./.github/workflows/ci.yml\n");
			expect(entry.content).toContain(`      expected: '["typecheck","Generated files"]'\n`);
			expect(entry.content).toContain(`      statuses: '["codecov/patch"]'\n`);
		});

		it("takes its statuses from the coverage provider's contexts when they are given", () => {
			host();
			const entries = generateWorkflowFiles({
				loaded: loadedFrom({
					name: "x",
					tasks: ["mark-stale", { name: "typecheck", required: true }],
					extraRequiredChecks: ["codecov/patch", "Generated files / Check"],
				}),
				repoRoot: root,
				statusContexts: [
					{ name: "cov/project", required: true },
					{ name: "cov/patch/a", required: false },
				],
				logger: getLogger(),
			});
			const entry = entries.find((e) => e.kind === "file" && e.path === ".github/workflows/ci.ci.yml");
			if (!entry || entry.kind !== "file") throw new Error("expected ci.ci.yml");
			expect(entry.content).toContain(`      expected: '["typecheck","codecov/patch","Generated files"]'\n`);
			expect(entry.content).toContain(`      statuses: '["cov/project"]'\n`);
		});

		it("is not written, and neither is the reusable that polls, when ci.aggregate says Sentinel posts it", () => {
			host();
			const entries = generateWorkflowFiles({
				loaded: loadedFrom({
					name: "x",
					tasks: ["mark-stale", { name: "typecheck", required: true }],
					extraRequiredChecks: ["codecov/patch"],
					ci: { aggregate: "sentinel" },
				}),
				repoRoot: root,
				logger: getLogger(),
			});
			const paths = entries.flatMap((e) => (e.kind === "file" ? [e.path] : []));
			expect(paths).not.toContain(".github/workflows/ci.ci.yml");
			expect(paths).not.toContain(".github/workflows/ci.yml");
			// every other reusable and caller is still written
			expect(paths).toContain(".github/workflows/test-unit.yml");
			expect(paths).toContain(".github/workflows/mark-stale.yml");
		});

		it("is not written, and neither is the reusable that polls, when ci.aggregate says there is none", () => {
			host();
			const entries = generateWorkflowFiles({
				loaded: loadedFrom({
					name: "x",
					tasks: ["mark-stale", { name: "typecheck", required: true }],
					ci: { aggregate: "none" },
				}),
				repoRoot: root,
				logger: getLogger(),
			});
			const paths = entries.flatMap((e) => (e.kind === "file" ? [e.path] : []));
			expect(paths).not.toContain(".github/workflows/ci.ci.yml");
			expect(paths).not.toContain(".github/workflows/ci.yml");
			expect(paths).toContain(".github/workflows/test-unit.yml");
		});

		it("keeps the caller and the reusable when ci.aggregate says actions, as when it is not set", () => {
			host();
			const entries = generateWorkflowFiles({
				loaded: loadedFrom({
					name: "x",
					tasks: ["mark-stale", { name: "typecheck", required: true }],
					extraRequiredChecks: ["codecov/patch"],
					ci: { aggregate: "actions" },
				}),
				repoRoot: root,
				logger: getLogger(),
			});
			const paths = entries.flatMap((e) => (e.kind === "file" ? [e.path] : []));
			expect(paths).toContain(".github/workflows/ci.ci.yml");
			expect(paths).toContain(".github/workflows/ci.yml");
		});

		it("is not written when nothing is required", () => {
			host();
			expect(generate().some((e) => e.kind === "file" && e.path.endsWith("ci.ci.yml"))).toBe(false);
		});

		it("is not written in a repo that does not host the reusables: polling for every check costs quota", () => {
			expect(aggregate().some((e) => e.kind === "file" && e.path.endsWith("ci.yml"))).toBe(false);
		});

		it("is not written from a package's own config", () => {
			host();
			mkdirSync(join(root, "apps"));
			mkdirSync(join(root, "apps", "web"));
			const entries = generateWorkflowFiles({
				loaded: {
					...loadedFrom({
						name: "x",
						tasks: [{ name: "typecheck", required: true }],
					}),
					filepath: join(root, "apps", "web", "holocron.config.json"),
				},
				repoRoot: root,
				logger: getLogger(),
			});
			expect(entries.some((e) => e.kind === "file" && e.path.endsWith("ci.ci.yml"))).toBe(false);
		});
	});

	it("gives a repo without the ci package the flat names, calling the reusables in holocron at ci-v1", () => {
		const entries = generate();
		expect(entries.map((entry) => (entry.kind === "file" ? entry.path : ""))).toEqual([
			".github/workflows/mark-stale.yml",
			".github/workflows/test-unit.yml",
		]);
		const stale = entries[0]!;
		if (stale.kind !== "file") throw new Error("expected a file");
		expect(stale.content).toContain("theholocron/holocron/.github/workflows/mark-stale.yml@ci-v1");
		expect(stale.content).not.toContain("theholocron/.github/.github/");
		expect(stale.content).toMatch(/^name: mark-stale$/m);
		const unit = entries[1]!;
		if (unit.kind !== "file") throw new Error("expected a file");
		expect(unit.content).toMatch(/^name: test:unit$/m);
		expect(unit.content).toMatch(/^ {2}test-unit:\n {4}name: test:unit$/m);
		expect(unit.workflow).toEqual({ task: "test:unit", filename: "test-unit.yml" });
	});

	describe("the formatting split", () => {
		const tasks = (list: unknown[]) =>
			generateWorkflowFiles({
				loaded: loadedFrom({ name: "x", tasks: list as never, notifications: { workflow: false } }),
				repoRoot: root,
				logger: getLogger(),
			}).map((entry) => (entry.kind === "file" ? entry.path : `skip ${entry.step}`));

		it("writes a caller for lint:editorconfig and one for lint:markdown, and none for format", () => {
			mkdirSync(join(root, "ci"));
			writeFileSync(join(root, "ci", "package.json"), JSON.stringify({ name: "@theholocron/ci" }));
			const paths = tasks(["lint:editorconfig", "lint:markdown", "format"]);
			expect(paths.filter((path) => path.includes("/ci.lint-"))).toEqual([
				".github/workflows/ci.lint-editorconfig.yml",
				".github/workflows/ci.lint-markdown.yml",
			]);
			expect(paths.some((path) => path.includes("format"))).toBe(false);
		});

		it("writes both flat callers in a repo that does not host the reusables, and none for format", () => {
			expect(tasks(["lint:editorconfig", "lint:markdown", "format"])).toEqual([
				".github/workflows/lint-editorconfig.yml",
				".github/workflows/lint-markdown.yml",
			]);
			expect(tasks(["lint:markdown"])).toEqual([".github/workflows/lint-markdown.yml"]);
			// the old dotted name is no task: it writes no caller, and is reported as unknown
			expect(tasks(["sourceQuality.formatting"])).toEqual(["skip write workflow sourceQuality.formatting"]);
			expect(tasks([{ name: "lint:markdown", ci: false }])).toEqual([]);
			expect(tasks([{ name: "lint:markdown", sentinel: true }])).toEqual([]);
			// `format` alone has never written one
			expect(tasks(["format"])).toEqual([]);
		});
	});

	describe("the validate suite", () => {
		const paths = (tasks: string[], loadedTasks = tasks) =>
			generateWorkflowFiles({
				loaded: loadedFrom({ name: "x", tasks: loadedTasks, notifications: { workflow: false } }),
				repoRoot: root,
				logger: getLogger(),
			})
				.filter((entry) => entry.kind === "file" && entry.step.startsWith("write workflow"))
				.map((entry) => (entry.kind === "file" ? entry.path : ""));

		it("writes one caller per leaf listed, and none for the suite name or the old names", () => {
			host();
			expect(paths(["validate:specs", "validate:docs"])).toEqual([
				".github/workflows/ci.validate-specs.yml",
				".github/workflows/ci.validate-docs.yml",
			]);
			expect(paths(["validate:specs"])).toEqual([".github/workflows/ci.validate-specs.yml"]);
			expect(paths(["validate", "platform.repoValidation"])).toEqual([]);
		});

		it("names each caller for its leaf and has it call its own reusable", () => {
			host();
			const docs = generateWorkflowFiles({
				loaded: loadedFrom({ name: "x", tasks: ["validate:docs"] }),
				repoRoot: root,
				logger: getLogger(),
			}).find((entry) => entry.kind === "file" && entry.path.endsWith("ci.validate-docs.yml"));
			if (!docs || docs.kind !== "file") throw new Error("expected a file");
			expect(docs.content).toMatch(/^name: validate:docs$/m);
			expect(docs.content).toMatch(/^ {2}validate-docs:\n {4}name: validate:docs$/m);
			expect(docs.content).toContain("    uses: ./.github/workflows/validate-docs.yml\n");
		});

		it("gives a repo that does not host the reusables both flat callers", () => {
			expect(paths(["validate:specs", "validate:docs"])).toEqual([
				".github/workflows/validate-specs.yml",
				".github/workflows/validate-docs.yml",
			]);
		});
	});

	it("does not take another package named ci for the hosting package", () => {
		host("@acme/ci");
		expect(generate().every((entry) => entry.kind !== "file" || !entry.path.includes("/ci."))).toBe(true);
	});

	it("does not write the reusables from a package's own config, only from the root's", () => {
		host();
		mkdirSync(join(root, "apps"));
		mkdirSync(join(root, "apps", "web"));
		const entries = generateWorkflowFiles({
			loaded: {
				...loadedFrom({ name: "x", tasks: ["mark-stale"] }),
				filepath: join(root, "apps", "web", "holocron.config.json"),
			},
			repoRoot: root,
			logger: getLogger(),
		});
		expect(entries.map((entry) => (entry.kind === "file" ? entry.path : ""))).toEqual([
			".github/workflows/ci.mark-stale.yml",
		]);
	});
});

describe("generateTurboFiles", () => {
	it("skips when no task fans out, and writes turbo.json and the edits that go with it otherwise", async () => {
		const none = await generateTurboFiles({ loaded: loadedFrom({ name: "x" }), repoRoot: root });
		expect(none).toEqual([
			{
				kind: "skip",
				step: "write turbo.json",
				syncStep: "sync turbo.json",
				message: "no fan-out-eligible tasks configured",
			},
		]);

		writeFileSync(join(root, "package.json"), JSON.stringify({ name: "x", scripts: { build: "tsc" } }, null, 2));
		writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - packages/*\n");
		const entries = await generateTurboFiles({
			loaded: loadedFrom({ name: "x", tasks: ["typecheck"] }),
			repoRoot: root,
			logger: getLogger(),
		});
		expect(entries.map((e) => (e.kind === "file" ? e.path : e.kind))).toEqual(["turbo.json", "package.json"]);
	});
});

describe("generateRepoFiles", () => {
	it("gives the workflows, then the config files, then turbo.json", async () => {
		const entries = await generateRepoFiles({
			loaded: loadedFrom({ name: "x", tasks: ["typecheck"] }),
			repoRoot: root,
		});
		const steps = entries.map((e) => e.step);
		expect(steps.indexOf("write workflow typecheck")).toBeLessThan(steps.indexOf("write .yamllint.yml"));
		expect(steps.indexOf("write .yamllint.yml")).toBeLessThan(steps.indexOf("write turbo.json"));
	});
});

describe("generateRepoFiles and the repo's Prettier (#3335)", () => {
	const generate = async () =>
		(await generateRepoFiles({ loaded: loadedFrom({ name: "x", tasks: ["scan:code"] }), repoRoot: root }))
			.filter((e) => e.kind === "file")
			.map((e) => [e.path, e.content] as const);

	function installPrettier(config: object) {
		mkdirSync(join(root, "node_modules"));
		symlinkSync(
			dirname(createRequire(import.meta.url).resolve("prettier/package.json")),
			join(root, "node_modules", "prettier"),
			"dir"
		);
		writeFileSync(join(root, "package.json"), JSON.stringify({ name: "x", prettier: config }));
	}

	it("writes the generator's own text when the repo has no Prettier", async () => {
		const cron = (await generate()).find(([path]) => path === ".github/workflows/scan-code.yml")?.[1];
		expect(cron).toContain('- cron: "0 0 * * 1"');
	});

	it("writes a repo with singleQuote the single-quoted text its prettier --check wants, the same on every run", async () => {
		installPrettier({ singleQuote: true });
		const first = await generate();
		const workflow = first.find(([path]) => path === ".github/workflows/scan-code.yml")?.[1];
		expect(workflow).toContain("- cron: '0 0 * * 1'");
		expect(first.find(([path]) => path === ".github/dependabot.yml")?.[1]).not.toContain('"');
		expect(await generate()).toEqual(first);
	});

	it("leaves the generator's text for a repo whose Prettier already agrees with it", async () => {
		installPrettier({ semi: false });
		const workflow = (await generate()).find(([path]) => path === ".github/workflows/scan-code.yml")?.[1];
		expect(workflow).toContain('- cron: "0 0 * * 1"');
	});
});

describe("generateRepoFiles and actionlint (#3006)", () => {
	const paths = async (tasks: string[]) =>
		(await generateRepoFiles({ loaded: loadedFrom({ name: "x", tasks }), repoRoot: root }))
			.filter((e) => e.kind === "file")
			.map((e) => e.path);

	it("writes .github/actionlint.yaml when a caller carries cache-mode", async () => {
		const entries = await generateRepoFiles({
			loaded: loadedFrom({ name: "x", tasks: ["greet"] }),
			repoRoot: root,
		});
		const workflow = entries.find((e) => e.kind === "file" && e.path === ".github/workflows/greet.yml");
		expect(workflow?.kind === "file" && workflow.content).toContain("    cache-mode: read\n");
		const file = entries.find((e) => e.kind === "file" && e.path === ACTIONLINT_CONFIG_PATH);
		expect(file).toMatchObject({ kind: "file", content: ACTIONLINT_CONFIG });
		expect(ACTIONLINT_CONFIG).toContain('unexpected key "cache-mode"');
	});
	it("writes none when no caller carries it", async () => {
		expect(await paths(["typecheck"])).not.toContain(ACTIONLINT_CONFIG_PATH);
	});
});
