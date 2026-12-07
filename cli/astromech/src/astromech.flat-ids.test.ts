import { describe, expect, it, vi } from "vitest";

import { createAstromech } from "./astromech.js";

const PKG = JSON.stringify({ name: "@scope/x" });

function fs(files: Record<string, string>) {
	const CWD = "/repo";
	const rel = (p: string) => (p === CWD ? "" : p.startsWith(CWD + "/") ? p.slice(CWD.length + 1) : p);
	return {
		cwd: CWD,
		readFile: (p: string) => {
			const c = files[rel(p)];
			if (c === undefined) throw new Error(`ENOENT ${p}`);
			return c;
		},
		fileExists: (p: string) => files[rel(p)] !== undefined,
		listDir: (p: string) => {
			const prefix = rel(p) === "" ? "" : rel(p) + "/";
			return Object.keys(files)
				.filter((f) => f.startsWith(prefix) && !f.slice(prefix.length).includes("/"))
				.map((f) => f.slice(prefix.length));
		},
	};
}

describe("createAstromech() with the flat task ids", () => {
	const flat = [
		{ name: "typecheck", required: true },
		{ name: "lint:code", required: true, turbo: { dependsOn: ["@x/config#build"] } },
		{ name: "lint:editorconfig", required: true },
		{ name: "lint:markdown", required: true },
		"lint:data",
		{ name: "test:unit", required: true },
		"build",
		{ name: "release", with: { groups: ["a"] } },
		{ name: "deploy-docs", with: { preview: true } },
		"sync-templates",
		"mark-stale",
	];

	it("generates a thin caller named for each id, and a required check for each required one", () => {
		const astromech = createAstromech({ cwd: "/repo", config: { tasks: flat } });
		const callers = [...astromech.thinCallers().keys()];
		expect(callers).toEqual(
			expect.arrayContaining(["test:unit.yml", "lint:editorconfig.yml", "lint:markdown.yml", "mark-stale.yml"])
		);
		// `format` is a step of `lint:code`, so it has no caller of its own.
		expect(callers).not.toContain("format.yml");
		expect(Object.keys(JSON.parse(astromech.turboConfig()!).tasks)).toContain("test:unit");
		expect(astromech.requiredChecks(false)).toEqual(
			expect.arrayContaining(["typecheck / Run tsc --noEmit", "lint:editorconfig / Run editorconfig-checker"])
		);
	});

	it("generates no caller and no turbo task for an old dotted name", () => {
		const astromech = createAstromech({ cwd: "/repo", config: { tasks: ["verification.unitTests", "stale"] } });
		expect(astromech.thinCallers().size).toBe(0);
		expect(astromech.turboConfig()).toBeNull();
	});

	it("`format` has no workflow of its own, and a deploy that runs on release has none either", () => {
		const callers = createAstromech({
			cwd: "/repo",
			config: { tasks: ["format", { name: "deploy", with: { on: "release" } }] },
		}).thinCallers();
		expect(callers.size).toBe(0);
	});

	it("lists the runnable tasks, and none for an old name", () => {
		const names = (tasks: Array<string | { name: string }>) =>
			createAstromech({ cwd: "/repo", config: { tasks } }).runnableTasks();
		expect(names(["typecheck", "scan:code", "format", "label", "sync-repo"])).toEqual([
			"typecheck",
			"format",
			"sync-repo",
		]);
		expect(names(["sourceQuality.formatting", "deploy"])).toEqual([]);
	});

	it("writes a `holocron run <words>` script for a flat id, and one for its suite", () => {
		const scripts = createAstromech({
			cwd: "/repo",
			config: { tasks: ["test:unit", "deploy-preview"] },
		}).packageScripts();
		expect(scripts["test:unit"]).toBe("holocron run test unit --");
		expect(scripts["test"]).toBe("holocron run test --");
	});

	describe("in a workspace", () => {
		const WORKSPACE = { "package.json": PKG, "pnpm-workspace.yaml": "packages:\n  - packages/*\n" };
		const tasks = ["build", "test:unit", "lint:markdown", "format"];

		it("writes turbo-direct root scripts, the tool's command for a repo-scoped leaf, and turbo.json to match", () => {
			const astromech = createAstromech({ ...fs(WORKSPACE), config: { tasks, holocronScript: "node cli.mjs" } });
			expect(astromech.packageScripts()).toEqual({
				holocron: "node cli.mjs",
				build: "turbo run build",
				"test:unit": "turbo run test:unit",
				"lint:markdown": 'markdownlint-cli2 "**/*.md"',
				format: "prettier --write .",
				test: "turbo run test",
				lint: "turbo run lint",
			});
			expect(Object.keys(JSON.parse(astromech.turboConfig()!).tasks)).toEqual([
				"build",
				"test:unit",
				"//#lint:markdown",
				"test",
				"lint",
			]);
		});

		it("calls `holocron run` when the repo has no workspace file", () => {
			const astromech = createAstromech({ ...fs({ "package.json": PKG }), config: { tasks } });
			expect(astromech.packageScripts()["build"]).toBe("holocron run build --");
			expect(Object.keys(JSON.parse(astromech.turboConfig()!).tasks)).toEqual(["build", "test:unit"]);
		});

		it("calls `holocron run` when the workspace has nothing turbo can run", () => {
			const astromech = createAstromech({ ...fs(WORKSPACE), config: { tasks: ["lint:commits"] } });
			expect(astromech.packageScripts()["lint:commits"]).toBe("holocron run lint commits --");
		});

		it("does not take the generated root scripts for a directly buildable root", () => {
			const astromech = createAstromech({ ...fs(WORKSPACE), config: { tasks } });
			const yaml = "packages:\n  - packages/*\n";
			expect(astromech.ensureRootWorkspaceMember(yaml, { build: "turbo run build" }).changed).toBe(false);
			expect(astromech.ensureRootWorkspaceMember(yaml, { build: "tsdown" }).changed).toBe(true);
			expect(astromech.ensureRootWorkspaceMember(yaml, { format: "prettier --write ." }).changed).toBe(false);
		});
	});

	it("reports an old task name as unknown, with the task ids, and runs nothing", () => {
		const exec = vi.fn(() => ({ exitCode: 0 }));
		const lines: string[] = [];
		const report = createAstromech({
			...fs({ "package.json": PKG }),
			print: (line) => lines.push(line),
			exec,
		}).run("delivery.deploy");
		expect(report).toMatchObject({ status: "unknown" });
		expect(lines.join("\n")).toMatch(/unknown task "delivery\.deploy" \(the task ids are test:unit, /);
		expect(exec).not.toHaveBeenCalled();
	});

	it("takes the words of the command line: the task, the job, the further positionals and --check", () => {
		const exec = vi.fn(() => ({ exitCode: 0 }));
		const astromech = createAstromech({
			...fs({ "package.json": PKG, "turbo.json": JSON.stringify({ tasks: { "test:unit": {} } }) }),
			exec,
			env: {},
			print: () => {},
			config: { tasks: ["test:unit"] },
		});
		astromech.run("test", { job: "unit", args: ["storybook"], passthrough: ["--watch"] });
		expect(exec).toHaveBeenCalledWith(
			expect.stringMatching(/turbo$/),
			["run", "test:unit", "--", "storybook", "--watch"],
			{ cwd: "/repo" }
		);
		const dry = createAstromech({
			...fs({ "package.json": PKG }),
			print: () => {},
			config: { tasks: ["format"] },
		}).run("format", { check: true, dryRun: true });
		expect(dry).toMatchObject({ status: "dry-run", command: "prettier --check ." });
	});
});
