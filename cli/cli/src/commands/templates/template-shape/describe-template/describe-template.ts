import {
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readlinkSync,
	rmSync,
	symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { checkPackageScripts, readWorkspacePackages } from "@theholocron/astromech";
import { fakeLogger } from "@theholocron/observability/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { loadConfig } from "../../../../config/config-system.js";
import type { Source } from "../../../../plugin/index.js";
import { runNew } from "../../../new/new.js";
import { checkDeps, planDeps } from "../../../probe/deps/index.js";
import { ORG_BLOCK_BEGIN } from "../../../repo-files/generate-agent-files.js";
import { generateRepoFiles } from "../../../repo-files/generate-repo-files.js";
import { copyTree } from "../copy-tree/index.js";
import type { TemplateShapeOptions } from "./describe-template.type.js";

/** Files `generateRepoFiles()` rewrites in a template that already has them (a merge), not ones it adds. */
const MERGED = ["AGENTS.md", "package.json", "pnpm-workspace.yaml", ".gitignore", ".claude/settings.json"];

/** Tools that only a hook `holocron sync` generates runs, so no file a template keeps imports or names them as a script. */
const HOOK_ONLY_TOOLS = ["lint-staged"];

/** The fields of a task entry these checks read. */
interface TaskShape {
	name: string;
	sentinel?: boolean;
	with?: Record<string, unknown>;
}

/** Paths no template keeps, whatever its type. */
const NEVER = ["pnpm-lock.yaml", "CHANGELOG.md", ".git", ".github", ".husky", "codecov.yml"];

/** This package (`@theholocron/cli`), built: what a template's `holocron.config.ts` imports. */
const CLI = resolve(fileURLToPath(new URL("../../../../..", import.meta.url)));

/** `@theholocron/astro-config`'s manifest: its peers are what a template's docs build resolves from the root. */
const ASTRO_CONFIG = resolve(
	fileURLToPath(new URL("../../../../../../../configs/astro-config/package.json", import.meta.url))
);

/** `@theholocron/tsconfig`, which a template's `tsconfig.json` extends and the config loader reads. */
const TSCONFIG = resolve(fileURLToPath(new URL("../../../../../../../configs/tsconfig", import.meta.url)));

/**
 * Registers the shape checks of `templates/<type>` (#2936, spec `tech-template-repos`): no file that `setup` or `sync`
 * writes is kept, the config loads from a copy outside the checkout and lists `scan:secrets`, no `@theholocron/*`
 * dependency has a version of its own, and `runNew()` with a fake `source` renames the copy. The calling test file must
 * mock `node:child_process` itself (`vi.mock` is hoisted per file, so it cannot be done here):
 *
 * ```ts
 * vi.mock("node:child_process", () => ({ execFileSync: vi.fn(), spawnSync: vi.fn(() => ({ status: 0, error: undefined })) }));
 * describeTemplate("base", { config: "json", packageJson: false });
 * ```
 */
export function describeTemplate(type: string, options: TemplateShapeOptions = {}): void {
	const shape = {
		config: "ts",
		packageJson: true,
		required: [],
		merged: [],
		absent: [],
		affected: false,
		slug: `${type}-template`,
		...options,
	};
	const configFile = `holocron.config.${shape.config}`;
	const template = resolve(fileURLToPath(new URL(`../../../../../../../templates/${type}`, import.meta.url)));

	let work: string;
	let copy: string;

	beforeEach(() => {
		work = mkdtempSync(join(tmpdir(), `template-${type}-`));
		// A copy outside this checkout, so the loader finds no `.holocron/` of this repo above it.
		copy = join(work, "copy");
		copyTree(template, copy);
		if (shape.config === "ts") {
			mkdirSync(join(copy, "node_modules", "@theholocron"), { recursive: true });
			symlinkSync(CLI, join(copy, "node_modules", "@theholocron", "cli"));
			symlinkSync(TSCONFIG, join(copy, "node_modules", "@theholocron", "tsconfig"));
		}
	});
	afterEach(() => {
		rmSync(work, { recursive: true, force: true });
	});

	describe(`templates/${type}`, () => {
		it("keeps what it needs, and no file that setup or sync writes, and no lockfile, changelog or git directory", async () => {
			for (const path of [configFile, "README.md", "AGENTS.md", "CLAUDE.md", ...shape.required]) {
				expect(existsSync(join(template, path)), path).toBe(true);
			}
			expect(existsSync(join(template, "package.json"))).toBe(shape.packageJson);
			expect(
				existsSync(join(template, shape.config === "ts" ? "holocron.config.json" : "holocron.config.ts"))
			).toBe(false);

			const loaded = await loadConfig(copy);
			const entries = await generateRepoFiles({ loaded, repoRoot: copy });
			const written = entries.flatMap((entry) => (entry.kind === "file" ? [entry.path] : []));
			expect(written).toContain(".github/dependabot.yml");
			expect(written).toContain(".editorconfig");

			const merged = new Set([...MERGED, ...shape.merged]);
			const kept = written.filter((path) => !merged.has(path) && existsSync(join(copy, path)));
			expect(kept).toEqual([]);
			for (const path of [...NEVER, ...shape.absent]) {
				expect(existsSync(join(copy, path)), path).toBe(false);
			}
			expect(readFileSync(join(template, "AGENTS.md"), "utf8")).not.toContain(ORG_BLOCK_BEGIN);
			expect(readlinkSync(join(template, "CLAUDE.md"))).toBe("AGENTS.md");
		});

		it("loads its config and lists the secret scan, with no `holocron-config` package", async () => {
			const loaded = await loadConfig(copy);
			const tasks = loaded.resolved.tasks as Array<string | { name: string }>;
			expect(tasks).toBeDefined();
			const names = tasks.map((task) => (typeof task === "string" ? task : task.name));
			expect(names).toContain("scan:secrets");
			const source = readFileSync(join(template, configFile), "utf8");
			expect(source).not.toContain("holocron-config");
			if (shape.config === "ts") expect(source).toContain("@theholocron/cli/presets");
			if (shape.packageJson)
				expect(readFileSync(join(template, "package.json"), "utf8")).not.toContain("holocron-config");
		});

		it("declares a `credentials` provider, so `new repo`'s children can read the Environments of the repo it ran in (#3074)", async () => {
			const loaded = await loadConfig(copy);
			const providers = loaded.resolved.providers as
				Record<string, { tuples: Array<{ packageName: string }> } | undefined> | undefined;
			expect(providers?.["credentials"]?.tuples.map((t) => t.packageName)).toEqual([
				"@theholocron/holocron-plugin-1password",
			]);
		});

		// pnpm writes `pnpm-lock.yaml` with single quotes, so a repo that formats it fails its own `format` check (#3086).
		it.runIf(shape.packageJson)("ignores the lockfile and the changelog in prettier (#3086)", () => {
			const ignored = readFileSync(join(template, ".prettierignore"), "utf8").split("\n");
			expect(ignored).toContain("pnpm-lock.yaml");
			expect(ignored).toContain("CHANGELOG.md");
		});

		// A template with no `package.json` (`base`) installs nothing, so it has no dependency to check.
		it.runIf(shape.packageJson)(
			"depends on the plugin package of every provider its config names (#3080)",
			async () => {
				const loaded = await loadConfig(copy);
				const providers = loaded.resolved.providers as Record<
					string,
					{ tuples?: Array<{ packageName: string }> } | undefined
				>;
				const pkg = JSON.parse(readFileSync(join(template, "package.json"), "utf8")) as {
					dependencies?: Record<string, string>;
					devDependencies?: Record<string, string>;
				};
				const declared = new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }));
				const missing = Object.values(providers)
					.flatMap((provider) => (provider?.tuples ?? []).map((tuple) => tuple.packageName))
					.filter((name) => !declared.has(name));
				expect(missing).toEqual([]);
			}
		);

		// A plugin is loaded by name at runtime, so Knip sees no import of it and `lint:unused` fails on a repo made
		// from the template unless its knip config lists the package in `ignoreDependencies`.
		it.runIf(shape.packageJson && existsSync(join(template, "knip.config.ts")))(
			"lists the plugin package of every provider its config names in knip's ignoreDependencies (#3087)",
			async () => {
				const loaded = await loadConfig(copy);
				const providers = loaded.resolved.providers as Record<
					string,
					{ tuples?: Array<{ packageName: string }> } | undefined
				>;
				const knip = readFileSync(join(template, "knip.config.ts"), "utf8");
				const missing = Object.values(providers)
					.flatMap((provider) => (provider?.tuples ?? []).map((tuple) => tuple.packageName))
					.filter((name) => !knip.includes(`"${name}"`));
				expect(missing).toEqual([]);
			}
		);

		// `holocron sync` writes the git hooks (`.husky/`), and the template keeps none, so Knip sees no use of a tool
		// only a hook runs and reports it as an unused devDependency (#3103). Knip itself cannot run here: it needs the
		// template's dependencies installed, which takes the network.
		it.runIf(shape.packageJson && existsSync(join(template, "knip.config.ts")))(
			"lists a declared devDependency that only a generated hook runs in knip's ignoreDependencies (#3103)",
			() => {
				const pkg = JSON.parse(readFileSync(join(template, "package.json"), "utf8")) as {
					dependencies?: Record<string, string>;
					devDependencies?: Record<string, string>;
				};
				const declared = new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }));
				const knip = readFileSync(join(template, "knip.config.ts"), "utf8");
				const missing = HOOK_ONLY_TOOLS.filter((name) => declared.has(name) && !knip.includes(`"${name}"`));
				expect(missing).toEqual([]);
			}
		);

		it("uses the checks the system has:Sentinel's lint checks and the options of its type (#3012)", async () => {
			const loaded = await loadConfig(copy);
			const tasks = (loaded.resolved.tasks as Array<string | TaskShape>).map((task) =>
				typeof task === "string" ? { name: task } : task
			);
			const byName = new Map(tasks.map((task) => [task.name, task]));
			// A template on the node preset lists the three diff-only lint checks, which Sentinel's App posts.
			for (const name of ["lint:commits", "lint:editorconfig", "lint:markdown"]) {
				expect(byName.has(name), name).toBe(shape.config === "ts");
				if (byName.has(name)) expect(byName.get(name)?.sentinel, name).toBe(true);
			}
			for (const name of ["test:unit", "typecheck"]) {
				const affected = (byName.get(name)?.with as { affected?: boolean } | undefined)?.affected;
				expect(affected === true, name).toBe(shape.affected);
			}
		});

		it("passes the repo's own dependency and script rules, and lists `validate:deps` (#3015)", async () => {
			if (!shape.packageJson) return;
			const loaded = await loadConfig(copy);
			const names = (loaded.resolved.tasks as Array<string | TaskShape>).map((task) =>
				typeof task === "string" ? task : task.name
			);
			expect(names).toContain("validate:deps");
			// `probe deps check` on the copy as `holocron sync` leaves it: a catalog placed where the rule wants it, no
			// literal `turbo` and no unused entry. (`probe generated check` also needs the files only `setup` writes, #3009.)
			expect(checkDeps(planDeps(copy))).toEqual([]);
			const packages = readWorkspacePackages(copy).map((pkg) => pkg.path ?? `${pkg.dir}/${pkg.slug}`);
			for (const location of [".", ...packages]) {
				const file = join(copy, location, "package.json");
				const { scripts } = JSON.parse(readFileSync(file, "utf8")) as { scripts: Record<string, string> };
				const problems = checkPackageScripts(scripts, location === "." ? "root" : "package");
				expect(problems, location).not.toContainEqual(expect.objectContaining({ level: "fail" }));
			}
		});

		it("ships the wiki scaffolding when its config declares a wiki, and none when it does not (#3024)", async () => {
			const loaded = await loadConfig(copy);
			const wiki = loaded.resolved.providers.wiki;
			if (wiki === undefined) {
				expect(existsSync(join(template, "fern"))).toBe(false);
				return;
			}
			const { domain, fernOrg } = (wiki as { tuple: { options: unknown } }).tuple.options as {
				domain: string;
				fernOrg: string;
			};
			const docs = readFileSync(join(template, "fern", "docs.yml"), "utf8");
			const fernConfig = JSON.parse(readFileSync(join(template, "fern", "fern.config.json"), "utf8")) as {
				organization: string;
				version: string;
			};
			// What `setup` would write for this repository, named after the template so `new repo` renames it.
			expect(docs).toContain(`url: ${fernOrg}.docs.buildwithfern.com/${shape.slug}\n`);
			expect(docs).toContain(`custom-domain: ${domain}/${shape.slug}\n`);
			expect(docs).toContain(`repo: ${shape.slug}\n`);
			expect(fernConfig.organization).toBe(fernOrg);
			expect(fernConfig.version).toMatch(/^\d+\.\d+\.\d+$/);
			// Every page the navigation names is a file the template keeps.
			const pages = [...docs.matchAll(/^\s+path: (\S+)$/gm)].map((match) => match[1]!);
			expect(pages.length).toBeGreaterThan(0);
			for (const page of pages) expect(existsSync(join(template, "fern", page)), page).toBe(true);
		});

		it("pins no version of the CLI or a plugin of its own", () => {
			if (!shape.packageJson) return;
			const pkg = JSON.parse(readFileSync(join(template, "package.json"), "utf8")) as {
				dependencies?: Record<string, string>;
				devDependencies?: Record<string, string>;
			};
			const own = Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).filter(([name]) =>
				name.startsWith("@theholocron/")
			);
			expect(own.length).toBeGreaterThan(0);
			expect(own.filter(([, range]) => !range.startsWith("catalog:"))).toEqual([]);
		});

		it.runIf(Boolean(shape.packageJson) && existsSync(join(template, "astro.config.ts")))(
			"declares every peer of the docs config it builds with, each with a catalog entry (#3104)",
			() => {
				const read = (file: string): Record<string, Record<string, string> | undefined> =>
					JSON.parse(readFileSync(file, "utf8")) as Record<string, Record<string, string> | undefined>;
				const pkg = read(join(template, "package.json"));
				const declared = { ...pkg.dependencies, ...pkg.devDependencies };
				const peers = Object.keys(read(ASTRO_CONFIG).peerDependencies as Record<string, string>);
				const workspace = readFileSync(join(template, "pnpm-workspace.yaml"), "utf8");
				expect(peers.length).toBeGreaterThan(0);
				// pnpm does not hoist a peer to the root, so a missing one fails to resolve in the docs build.
				expect(peers.filter((name) => declared[name] === undefined)).toEqual([]);
				expect(peers.filter((name) => !new RegExp(`^\\s+"?${name}"?:`, "m").test(workspace))).toEqual([]);
			}
		);

		it("is renamed by `new repo`: the slug, the description and the homepage reach the files", async () => {
			const calls: string[][] = [];
			const report = await runNew({
				type,
				name: "my-library",
				description: "My library description",
				homepage: "https://my-library.example.com",
				cwd: work,
				noVerify: true,
				// `new repo` asks for the admin token before it creates anything (#3052); this one is never used.
				token: "test-admin-token",
				findCheckout: () => undefined,
				// `createRepoFromTemplate` makes the repository; the copy stands in for the clone of it.
				source: {
					key: "source",
					providerName: "github",
					createRepoFromTemplate: async (input: { template: string; owner: string; name: string }) => {
						calls.push(["createRepoFromTemplate", input.template]);
						return {
							fullName: `${input.owner}/${input.name}`,
							cloneUrl: "https://github.com/theholocron/my-library.git",
							created: true,
						};
					},
				} as unknown as Source,

				logger: fakeLogger(),
				print: () => undefined,
				exec: (cmd, args) => {
					calls.push([cmd, ...args]);
					if (cmd === "git" && args[0] === "clone") copyTree(template, join(work, "my-library"));
				},
			});

			expect(report.status).toBe("ok");
			const create = calls.find((call) => call[0] === "createRepoFromTemplate");
			expect(create).toContain(`theholocron/${shape.slug}`);
			const dir = join(work, "my-library");
			if (shape.packageJson) {
				const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as Record<string, string>;
				expect(pkg["name"]).toBe("@theholocron/my-library");
				expect(pkg["description"]).toBe("My library description");
				expect(pkg["homepage"]).toBe("https://my-library.example.com");
			}
			const readme = readFileSync(join(dir, "README.md"), "utf8");
			expect(readme).toContain("`@theholocron/my-library`");
			expect(readme).toContain("My library description");
			expect(readme).not.toContain(shape.slug);
			expect(readme).not.toContain("Getting Started");
			expect(readFileSync(join(dir, "AGENTS.md"), "utf8")).toContain("My library description");
			expect(readFileSync(join(dir, configFile), "utf8")).toContain("My library description");
			expect(lstatSync(join(dir, "CLAUDE.md")).isSymbolicLink()).toBe(true);
			if (existsSync(join(template, "fern"))) {
				const docs = readFileSync(join(dir, "fern", "docs.yml"), "utf8");
				expect(docs).toContain("/my-library\n");
				expect(docs).not.toContain(shape.slug);
			}
			expect(calls).toContainEqual(["git", "commit", "-s", "-m", `chore: bootstrap from ${shape.slug}`]);
		});
	});
}
