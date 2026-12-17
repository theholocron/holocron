import { describe, expect, it } from "vitest";

import { ensureRootWorkspaceMember, ensureTurboDependency, turboConfig } from "./turbo.js";

/** The `build` task's inputs and outputs as the registry gives them, written out once so a change to them is one edit. */
const BUILD_INPUTS = ["$TURBO_DEFAULT$", ".env", ".env.production", "$TURBO_ROOT$/tsdown.config.ts"];
const BUILD_OUTPUTS = ["dist/**", ".next/**", "!.next/cache/**", "out/**"];

/** The generated `inputs` of one task. */
function taskInputs(task: string): string[] {
	const parsed = JSON.parse(turboConfig({ tasks: [task] })!) as { tasks: Record<string, { inputs: string[] }> };
	return parsed.tasks[task]!.inputs;
}

describe("turboConfig", () => {
	it("returns null with no config", () => {
		expect(turboConfig({})).toBeNull();
	});

	it("returns null when no task in the manifest has turbo fan-out config", () => {
		// sync-repo / lint:commits have no `turbo` entry in
		// the registry — whole-repo tools, never fanned out.
		expect(turboConfig({ tasks: ["sync-repo", "lint:commits"] })).toBeNull();
	});

	it("emits an entry per fan-out-eligible task, keyed by task name", () => {
		const content = turboConfig({
			tasks: ["typecheck", "test:unit"],
		});
		expect(content).not.toBeNull();
		const parsed = JSON.parse(content!) as { tasks: Record<string, unknown> };
		expect(Object.keys(parsed.tasks)).toEqual(["typecheck", "test:unit"]);
	});

	it("carries each task's exact inputs/outputs/dependsOn from the registry", () => {
		const content = turboConfig({ tasks: ["build"] });
		const parsed = JSON.parse(content!) as {
			tasks: Record<string, { inputs: string[]; outputs: string[]; dependsOn: string[] }>;
		};
		expect(parsed.tasks["build"]).toEqual({
			inputs: BUILD_INPUTS,
			outputs: BUILD_OUTPUTS,
			dependsOn: ["^build"],
		});
	});

	it("caches a Next app's build (holocron#3155): .next without its cache, and the static export in out", () => {
		const outputs = (
			JSON.parse(turboConfig({ tasks: ["build"] })!) as { tasks: Record<string, { outputs: string[] }> }
		).tasks["build"]!.outputs;
		expect(outputs).toContain(".next/**");
		expect(outputs).toContain("!.next/cache/**");
		expect(outputs).toContain("out/**");
		// a library's `dist` is still cached
		expect(outputs).toContain("dist/**");
		// the exclusion comes after the pattern it excludes from, which is how turbo reads it
		expect(outputs.indexOf("!.next/cache/**")).toBeGreaterThan(outputs.indexOf(".next/**"));
	});

	it("keys a build on every tracked file of the package, and on the env files a Next build reads", () => {
		const inputs = taskInputs("build");
		expect(inputs).toContain("$TURBO_DEFAULT$");
		expect(inputs).toContain(".env");
		expect(inputs).toContain(".env.production");
	});

	// A package whose code is in `app/` (Next App Router) or whose tests are in `__tests__/` must not replay a cached
	// result for changed code: a narrow `src/**` list left the hash unchanged.
	it.each(["test:unit", "typecheck", "lint:code", "build"])(
		"%s is keyed on every file of the package, not on src and test only",
		(task) => {
			const inputs = taskInputs(task);
			expect(inputs).toContain("$TURBO_DEFAULT$");
			for (const narrow of ["src/**", "test/**", "app/**", "pages/**"]) {
				expect(inputs).not.toContain(narrow);
			}
		}
	);

	it.each(["test:unit", "typecheck"])("%s leaves the package README and CHANGELOG out of its key", (task) => {
		const inputs = taskInputs(task);
		expect(inputs).toContain("!README.md");
		expect(inputs).toContain("!CHANGELOG.md");
		// a negation only subtracts: it comes after the default it subtracts from
		expect(inputs.indexOf("!README.md")).toBeGreaterThan(inputs.indexOf("$TURBO_DEFAULT$"));
	});

	it("keeps the repo-root tool configs of test:unit and lint:code in the key", () => {
		expect(taskInputs("test:unit")).toContain("$TURBO_ROOT$/vitest.config.ts");
		expect(taskInputs("lint:code")).toContain("$TURBO_ROOT$/eslint.config.ts");
	});

	it("includes the always-on globalDependencies + $schema", () => {
		const content = turboConfig({ tasks: ["typecheck"] });
		const parsed = JSON.parse(content!) as { $schema: string; globalDependencies: string[] };
		expect(parsed.$schema).toBe("https://turborepo.org/schema.json");
		expect(parsed.globalDependencies).toEqual([
			"pnpm-workspace.yaml",
			"tsconfig.json",
			"holocron.config.*",
			"astromech.config.*",
			".holocron/**",
		]);
	});

	it("skips a task marked local: false", () => {
		expect(turboConfig({ tasks: [{ name: "typecheck", local: false }] })).toBeNull();
	});

	it("mixes fan-out and non-fan-out tasks — only the eligible ones appear", () => {
		const content = turboConfig({
			tasks: ["lint:code", "sourceQuality.formatting", "sync-repo"],
		});
		const parsed = JSON.parse(content!) as { tasks: Record<string, unknown> };
		expect(Object.keys(parsed.tasks)).toEqual(["lint:code"]);
	});

	it("accepts bare string tasks the same as object entries", () => {
		const bare = turboConfig({ tasks: ["typecheck"] });
		const object = turboConfig({ tasks: [{ name: "typecheck" }] });
		expect(bare).toEqual(object);
	});

	it("ends with a trailing newline (matches prettier's file-ending convention)", () => {
		const content = turboConfig({ tasks: ["typecheck" as const] });
		expect(content?.endsWith("}\n")).toBe(true);
	});

	it("appends a per-repo turbo.passThroughEnv override to the registry default", () => {
		const content = turboConfig({
			tasks: [{ name: "build", turbo: { passThroughEnv: ["SENTRY_AUTH_TOKEN"] } }],
		});
		const parsed = JSON.parse(content!) as { tasks: Record<string, { passThroughEnv?: string[] }> };
		expect(parsed.tasks["build"]?.passThroughEnv).toEqual(["SENTRY_AUTH_TOKEN"]);
	});

	it("appends a per-repo turbo.dependsOn override to the registry default, without repeating one", () => {
		const content = turboConfig({
			tasks: [
				{
					name: "lint:code",
					turbo: { dependsOn: ["@x/config#build", "^build"] },
				},
			],
		});
		const parsed = JSON.parse(content!) as { tasks: Record<string, { dependsOn: string[] }> };
		expect(parsed.tasks["lint:code"]?.dependsOn).toEqual(["^build", "@x/config#build"]);
	});

	it("keys a task by its id in script spelling, and keeps a ref that is no registry task as it is", () => {
		const parsed = JSON.parse(
			turboConfig({
				tasks: [
					"typecheck",
					"test:unit",
					"build",
					{ name: "lint:code", turbo: { dependsOn: ["codegen", "@x/config#generate"] } },
				],
			})!
		) as { tasks: Record<string, { dependsOn: string[] }> };
		expect(Object.keys(parsed.tasks)).toEqual(["typecheck", "test:unit", "build", "lint:code"]);
		expect(parsed.tasks["test:unit"]!.dependsOn).toEqual(["build", "^build"]);
		expect(parsed.tasks["lint:code"]!.dependsOn).toEqual(["^build", "codegen", "@x/config#generate"]);
	});

	it("writes no task for an old dotted name", () => {
		expect(turboConfig({ tasks: ["verification.unitTests", "delivery.build"] })).toBeNull();
	});

	it("leaves out the own-package build a task waits on when the manifest lists no build (#3026)", () => {
		const parsed = JSON.parse(turboConfig({ tasks: ["typecheck", "test:unit"] })!) as {
			tasks: Record<string, { dependsOn: string[] }>;
		};
		expect(parsed.tasks["test:unit"]!.dependsOn).toEqual(["^build"]);
		expect(parsed.tasks.typecheck!.dependsOn).toEqual(["^build"]);
	});

	it("spells a flat id in a dependsOn override like the entry, and leaves other references alone", () => {
		const parse = (content: string | null) =>
			(JSON.parse(content!) as { tasks: Record<string, { dependsOn: string[] }> }).tasks;
		const refs = ["@x/config#build", "//#lint:markdown", "^typecheck"];
		expect(
			parse(turboConfig({ tasks: [{ name: "lint:code", turbo: { dependsOn: refs } }] }))["lint:code"]!.dependsOn
		).toEqual(["^build", "@x/config#build", "//#lint:markdown", "^typecheck"]);
	});

	describe("in a monorepo", () => {
		const tasks = ["build", "test:unit", "lint:code", "lint:markdown", "lint:commits", "format", "scan:secrets"];
		const parse = (content: string | null) => (JSON.parse(content!) as { tasks: Record<string, unknown> }).tasks;

		it("adds an uncached //# root task per repo-scoped suite leaf with a local tool", () => {
			const parsed = parse(turboConfig({ tasks }, { monorepo: true }));
			expect(parsed["//#lint:markdown"]).toEqual({ cache: false });
			expect(parsed["//#scan:secrets"]).toEqual({ cache: false });
			expect(parsed).not.toHaveProperty("//#format");
			expect(parsed).not.toHaveProperty("//#lint:commits");
			expect(parsed).not.toHaveProperty("//#test:unit");
			expect(parsed).not.toHaveProperty("//#build");
		});

		it("adds an aggregator per suite that depends on its leaves, with the root task for a repo-scoped one", () => {
			const parsed = parse(turboConfig({ tasks }, { monorepo: true }));
			expect(parsed["test"]).toEqual({ dependsOn: ["test:unit"] });
			expect(parsed["lint"]).toEqual({ dependsOn: ["lint:code", "//#lint:markdown"] });
			expect(parsed["scan"]).toEqual({ dependsOn: ["//#scan:secrets"] });
		});

		it("depends on the key a legacy-spelled leaf has", () => {
			const parsed = parse(turboConfig({ tasks: ["test:unit"] }, { monorepo: true }));
			expect(parsed["test"]).toEqual({ dependsOn: ["test:unit"] });
		});

		it("writes a file when only root tasks exist", () => {
			expect(Object.keys(parse(turboConfig({ tasks: ["lint:markdown"] }, { monorepo: true })))).toEqual([
				"//#lint:markdown",
				"lint",
			]);
		});

		it("writes neither in a single package", () => {
			expect(Object.keys(parse(turboConfig({ tasks }))).sort()).toEqual(["build", "lint:code", "test:unit"]);
		});
	});

	it("keeps the registry dependsOn when no override is given", () => {
		const content = turboConfig({ tasks: ["lint:code"] });
		const parsed = JSON.parse(content!) as { tasks: Record<string, { dependsOn: string[] }> };
		expect(parsed.tasks["lint:code"]?.dependsOn).toEqual(["^build"]);
	});

	it("rejects a turbo.dependsOn that is not an array of strings", () => {
		expect(() =>
			turboConfig({
				tasks: [{ name: "build", turbo: { dependsOn: "^build" as never } }],
			})
		).toThrow(/turbo\.dependsOn must be an array of strings/);
	});

	it("omits passThroughEnv entirely when no override is given", () => {
		const content = turboConfig({ tasks: ["build"] });
		const parsed = JSON.parse(content!) as { tasks: Record<string, { passThroughEnv?: string[] }> };
		expect(parsed.tasks["build"]?.passThroughEnv).toBeUndefined();
	});

	it("ignores an empty passThroughEnv override the same as no override", () => {
		const content = turboConfig({ tasks: [{ name: "build", turbo: { passThroughEnv: [] } }] });
		const parsed = JSON.parse(content!) as { tasks: Record<string, { passThroughEnv?: string[] }> };
		expect(parsed.tasks["build"]?.passThroughEnv).toBeUndefined();
	});

	it("leaves inputs/outputs/dependsOn untouched when only passThroughEnv is overridden", () => {
		const content = turboConfig({
			tasks: [{ name: "build", turbo: { passThroughEnv: ["FOO"] } }],
		});
		const withOverride = JSON.parse(content!) as {
			tasks: Record<string, { inputs: string[]; outputs: string[]; dependsOn: string[] }>;
		};
		const withoutOverride = JSON.parse(turboConfig({ tasks: ["build"] })!) as typeof withOverride;
		expect(withOverride.tasks["build"]?.inputs).toEqual(withoutOverride.tasks["build"]?.inputs);
		expect(withOverride.tasks["build"]?.outputs).toEqual(withoutOverride.tasks["build"]?.outputs);
		expect(withOverride.tasks["build"]?.dependsOn).toEqual(withoutOverride.tasks["build"]?.dependsOn);
	});

	it("a passThroughEnv override on a task with no turbo entry stays a no-op", () => {
		// sync-repo has no TurboTaskConfig — the override channel is
		// there to add onto an eligible task's config, not to make an
		// ineligible task suddenly fan out.
		expect(turboConfig({ tasks: [{ name: "sync-repo", turbo: { passThroughEnv: ["FOO"] } }] })).toBeNull();
	});

	it("appends a per-repo turbo.inputs override to the registry default, not replacing it (holocron#845)", () => {
		// theholocron/configs is entirely flat-layout (index.ts, presets/*.ts,
		// … directly under the package root, no src/ directory anywhere) —
		// a narrow default would match nothing there, so an extra glob is how a
		// package adds a file the registry default does not name.
		const content = turboConfig({
			tasks: [{ name: "build", turbo: { inputs: ["**/*.ts"] } }],
		});
		const parsed = JSON.parse(content!) as { tasks: Record<string, { inputs: string[] }> };
		expect(parsed.tasks["build"]?.inputs).toEqual([...BUILD_INPUTS, "**/*.ts"]);
	});

	it("omits the inputs override entirely when none is given — the registry default is used as-is", () => {
		const content = turboConfig({ tasks: ["build"] });
		const parsed = JSON.parse(content!) as { tasks: Record<string, { inputs: string[] }> };
		expect(parsed.tasks["build"]?.inputs).toEqual(BUILD_INPUTS);
	});

	it("ignores an empty inputs override the same as no override", () => {
		const content = turboConfig({ tasks: [{ name: "build", turbo: { inputs: [] } }] });
		const withoutOverride = turboConfig({ tasks: ["build"] });
		expect(content).toEqual(withoutOverride);
	});

	it("leaves outputs/dependsOn untouched when only inputs is overridden", () => {
		const content = turboConfig({
			tasks: [{ name: "build", turbo: { inputs: ["**/*.ts"] } }],
		});
		const withOverride = JSON.parse(content!) as {
			tasks: Record<string, { outputs: string[]; dependsOn: string[] }>;
		};
		const withoutOverride = JSON.parse(turboConfig({ tasks: ["build"] })!) as typeof withOverride;
		expect(withOverride.tasks["build"]?.outputs).toEqual(withoutOverride.tasks["build"]?.outputs);
		expect(withOverride.tasks["build"]?.dependsOn).toEqual(withoutOverride.tasks["build"]?.dependsOn);
	});

	it("an inputs override on a task with no turbo entry stays a no-op", () => {
		expect(turboConfig({ tasks: [{ name: "sync-repo", turbo: { inputs: ["**/*.ts"] } }] })).toBeNull();
	});

	it("combines a passThroughEnv override and an inputs override on the same task", () => {
		const content = turboConfig({
			tasks: [{ name: "build", turbo: { passThroughEnv: ["SENTRY_AUTH_TOKEN"], inputs: ["**/*.ts"] } }],
		});
		const parsed = JSON.parse(content!) as {
			tasks: Record<string, { inputs: string[]; passThroughEnv?: string[] }>;
		};
		expect(parsed.tasks["build"]?.passThroughEnv).toEqual(["SENTRY_AUTH_TOKEN"]);
		expect(parsed.tasks["build"]?.inputs).toContain("**/*.ts");
	});

	it("accumulates an inputs override across two entries for the same task, instead of the later one overwriting the earlier (review on #845)", () => {
		// mergeLayers() concatenates `tasks` arrays rather than deduping by
		// name -- holocron.config.ts's own `tasks` plus a dedicated
		// astromech.config.ts's merged on top can legitimately produce two
		// entries for the same task name.
		const content = turboConfig({
			tasks: [{ name: "build", turbo: { inputs: ["**/*.ts"] } }, { name: "build" }],
		});
		const parsed = JSON.parse(content!) as { tasks: Record<string, { inputs: string[] }> };
		expect(parsed.tasks["build"]?.inputs).toContain("**/*.ts");
	});

	it("accumulates a passThroughEnv override across two entries for the same task", () => {
		const content = turboConfig({
			tasks: [{ name: "build", turbo: { passThroughEnv: ["FOO"] } }, { name: "build" }],
		});
		const parsed = JSON.parse(content!) as { tasks: Record<string, { passThroughEnv?: string[] }> };
		expect(parsed.tasks["build"]?.passThroughEnv).toEqual(["FOO"]);
	});

	it("merges two entries for the same task that each contribute their own inputs override", () => {
		const content = turboConfig({
			tasks: [
				{ name: "build", turbo: { inputs: ["**/*.ts"] } },
				{ name: "build", turbo: { inputs: ["**/*.tsx"] } },
			],
		});
		const parsed = JSON.parse(content!) as { tasks: Record<string, { inputs: string[] }> };
		expect(parsed.tasks["build"]?.inputs).toContain("**/*.ts");
		expect(parsed.tasks["build"]?.inputs).toContain("**/*.tsx");
		// Not duplicated beyond the two distinct globs each entry added.
		expect(parsed.tasks["build"]?.inputs).toHaveLength(BUILD_INPUTS.length + 2);
	});

	it("throws a clear error when turbo.inputs is a bare string instead of an array (review on #845)", () => {
		// A bare string would otherwise spread into individual characters
		// ([..."**/*.ts"] -> ["*", "*", "/", "*", ".", "t", "s"]) -- a config
		// loaded from JSON or plain JS isn't type-checked, so this has to be
		// a runtime check, not just a TypeScript type.
		expect(() =>
			turboConfig({ tasks: [{ name: "build", turbo: { inputs: "**/*.ts" as unknown as string[] } }] })
		).toThrow(/turbo\.inputs must be an array of strings/);
	});

	it("throws a clear error when turbo.inputs contains a non-string entry", () => {
		expect(() =>
			turboConfig({
				tasks: [{ name: "build", turbo: { inputs: [42] as unknown as string[] } }],
			})
		).toThrow(/turbo\.inputs must be an array of strings/);
	});

	it("throws a clear error when turbo.passThroughEnv is a bare string instead of an array", () => {
		expect(() =>
			turboConfig({
				tasks: [{ name: "build", turbo: { passThroughEnv: "FOO" as unknown as string[] } }],
			})
		).toThrow(/turbo\.passThroughEnv must be an array of strings/);
	});
});

// theholocron/observability's real pnpm-workspace.yaml (#692's actual repro)
// — root is the real library, `packages:` lists only the unrelated `docs`
// site. Used verbatim (not reconstructed) so the fix is proven against the
// exact shape that broke, not an idealized version of it. Built line-by-line
// (not a multi-line template literal) so the embedded YAML's own 2-space
// indentation doesn't read as this *source file's* indentation to
// editorconfig-checker (tab-indented, like the rest of the repo).
const OBSERVABILITY_WORKSPACE_YAML = [
	"packages:",
	'  - "docs"',
	"",
	"# Shared dep versions for this repo.",
	"catalog:",
	'  "@astrojs/react": ^6.0.0',
	"  react: ^19.2.0",
	"",
	"catalogs:",
	"  configs:",
	'    "@theholocron/eslint-config": ^8.2.0',
	"",
	"overrides:",
	'  "@eslint/json": ^1.2.0',
	"",
].join("\n");

describe("ensureRootWorkspaceMember", () => {
	it("is a no-op when root has no script matching a turbo-eligible task", () => {
		// holocron's own root shape: "build": "turbo run build" is an
		// orchestrator, not a "build" script itself.
		const yaml = "packages:\n  - docs\n  - packages/*\n";
		const result = ensureRootWorkspaceMember(
			yaml,
			{ build: "turbo run build", lint: "eslint .", test: "vitest run" },
			["build"]
		);
		expect(result).toEqual({ content: yaml, changed: false });
	});

	it("adds a quoted . entry when root has an eligible task and isn't already listed", () => {
		const yaml = 'packages:\n  - "docs"\n';
		const result = ensureRootWorkspaceMember(yaml, { build: "tsdown" }, ["build"]);
		expect(result.changed).toBe(true);
		expect(result.content).toBe('packages:\n  - "."\n  - "docs"\n');
	});

	it("fixes #692's exact real repro — observability's actual pnpm-workspace.yaml", () => {
		const result = ensureRootWorkspaceMember(
			OBSERVABILITY_WORKSPACE_YAML,
			{ build: "tsdown", "test:unit": "vitest run" },
			["build", "test:unit", "typecheck"]
		);
		expect(result.changed).toBe(true);
		expect(result.content).toContain('packages:\n  - "."\n  - "docs"');
		// Everything after packages: — catalog, catalogs, overrides — survives
		// completely untouched, not reformatted or reordered.
		expect(result.content).toContain('catalog:\n  "@astrojs/react": ^6.0.0\n  react: ^19.2.0');
		expect(result.content).toContain("catalogs:\n  configs:");
		expect(result.content).toContain('overrides:\n  "@eslint/json": ^1.2.0');
	});

	it("is idempotent — running it twice doesn't double-insert", () => {
		const once = ensureRootWorkspaceMember(OBSERVABILITY_WORKSPACE_YAML, { build: "tsdown" }, ["build"]);
		const twice = ensureRootWorkspaceMember(once.content, { build: "tsdown" }, ["build"]);
		expect(twice.changed).toBe(false);
		expect(twice.content).toBe(once.content);
	});

	it("is a no-op when root is already listed as .", () => {
		const yaml = 'packages:\n  - "."\n  - "docs"\n';
		const result = ensureRootWorkspaceMember(yaml, { build: "tsdown" }, ["build"]);
		expect(result).toEqual({ content: yaml, changed: false });
	});

	it("is a no-op when root is already listed as a bare (unquoted) .", () => {
		const yaml = "packages:\n  - .\n  - docs\n";
		const result = ensureRootWorkspaceMember(yaml, { build: "tsdown" }, ["build"]);
		expect(result).toEqual({ content: yaml, changed: false });
	});

	it("is a no-op when there's no packages: key at all — already single-package mode", () => {
		const yaml = "# no workspace packages configured\n";
		const result = ensureRootWorkspaceMember(yaml, { build: "tsdown" }, ["build"]);
		expect(result).toEqual({ content: yaml, changed: false });
	});

	it("handles an empty packages: list", () => {
		const yaml = "packages:\n\ncatalog:\n  foo: ^1.0.0\n";
		const result = ensureRootWorkspaceMember(yaml, { build: "tsdown" }, ["build"]);
		expect(result.changed).toBe(true);
		expect(result.content).toBe('packages:\n  - "."\n\ncatalog:\n  foo: ^1.0.0\n');
	});

	it("matches against every task name being turbo'd, not just the first", () => {
		const yaml = "packages:\n  - docs\n";
		const result = ensureRootWorkspaceMember(yaml, { "test:unit": "vitest run" }, ["build", "test:unit"]);
		expect(result.changed).toBe(true);
	});

	it("is a no-op when the only matching script is the generated holocron run <task> -- wrapper (#846)", () => {
		// theholocron/clients' actual pre-existing shape: root has
		// "typecheck": "holocron run typecheck --"
		// predating any of this tooling. Adding "." here would make turbo
		// invoke that exact wrapper, which re-delegates to turbo again — #747's
		// infinite recursion, confirmed empirically (~410 processes spawned).
		const yaml = "packages:\n  - packages/*\n";
		const result = ensureRootWorkspaceMember(yaml, { typecheck: "holocron run typecheck --" }, ["typecheck"]);
		expect(result).toEqual({ content: yaml, changed: false });
	});

	it("still adds . when at least one matching script is a real command, even if others are wrappers", () => {
		const yaml = 'packages:\n  - "docs"\n';
		const result = ensureRootWorkspaceMember(
			yaml,
			{
				build: "tsdown",
				typecheck: "holocron run typecheck --",
			},
			["build", "typecheck"]
		);
		expect(result.changed).toBe(true);
	});

	it("recognizes a wrapper built from a substituted holocronScript, not just the literal binary name", () => {
		const yaml = "packages:\n  - packages/*\n";
		const result = ensureRootWorkspaceMember(yaml, { build: "node packages/cli/dist/cli.mjs run build --" }, [
			"build",
		]);
		expect(result).toEqual({ content: yaml, changed: false });
	});
});

describe("ensureTurboDependency", () => {
	const pkgWithout = (extra: Record<string, unknown> = {}) =>
		JSON.stringify({ name: "demo", version: "1.0.0", ...extra });

	it("adds turbo pinned to the fallback version when there's no catalog entry", () => {
		const result = ensureTurboDependency(pkgWithout(), "packages:\n  - docs\n");
		expect(result.changed).toBe(true);
		const parsed = JSON.parse(result.content) as { devDependencies: Record<string, string> };
		expect(parsed.devDependencies.turbo).toBe("^2.10.12");
	});

	it("prefers catalog: when the repo's own pnpm-workspace.yaml already has a turbo entry", () => {
		const yaml = OBSERVABILITY_WORKSPACE_YAML.replace("catalog:", "catalog:\n  turbo: ^2.10.9");
		const result = ensureTurboDependency(pkgWithout(), yaml);
		expect(result.changed).toBe(true);
		const parsed = JSON.parse(result.content) as { devDependencies: Record<string, string> };
		expect(parsed.devDependencies.turbo).toBe("catalog:");
	});

	it("is a no-op when devDependencies.turbo already exists — never overrides a repo's own pin", () => {
		const pkg = pkgWithout({ devDependencies: { turbo: "^1.0.0" } });
		const result = ensureTurboDependency(pkg, "packages:\n  - docs\n");
		expect(result).toEqual({ content: pkg, changed: false });
	});

	it("preserves existing devDependencies entries, only adding turbo", () => {
		const pkg = pkgWithout({ devDependencies: { typescript: "^5.0.0" } });
		const result = ensureTurboDependency(pkg, "packages:\n  - docs\n");
		const parsed = JSON.parse(result.content) as { devDependencies: Record<string, string> };
		expect(parsed.devDependencies).toEqual({ typescript: "^5.0.0", turbo: "^2.10.12" });
	});

	it("is idempotent — running it twice doesn't re-touch an already-set entry", () => {
		const once = ensureTurboDependency(pkgWithout(), "packages:\n  - docs\n");
		const twice = ensureTurboDependency(once.content, "packages:\n  - docs\n");
		expect(twice.changed).toBe(false);
		expect(twice.content).toBe(once.content);
	});

	it("fixes #692's exact real repro — observability had no turbo devDependency at all", () => {
		const result = ensureTurboDependency(
			pkgWithout({ name: "@theholocron/observability" }),
			OBSERVABILITY_WORKSPACE_YAML
		);
		expect(result.changed).toBe(true);
		const parsed = JSON.parse(result.content) as { devDependencies: Record<string, string> };
		// observability's real pnpm-workspace.yaml (above) has no turbo catalog
		// entry — falls back to the pinned version, not "catalog:".
		expect(parsed.devDependencies.turbo).toBe("^2.10.12");
	});
});
