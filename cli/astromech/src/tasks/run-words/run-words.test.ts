import { describe, expect, it, vi } from "vitest";

import { noopLogger } from "../../utils/index.js";
import { runWords } from "./run-words.js";
import type { RunWordsInput } from "./run-words.type.js";

const CWD = "/repo";
const PKG = JSON.stringify({ name: "@scope/x" });
const TURBO = (tasks: string[]) => JSON.stringify({ tasks: Object.fromEntries(tasks.map((t) => [t, {}])) });

function setup(files: Record<string, string>, overrides: Partial<RunWordsInput> = {}) {
	const exec = vi.fn((_c: string, _a: string[], _o: { cwd: string }) => ({ exitCode: 0 }));
	const lines: string[] = [];
	const rel = (p: string) => (p === CWD ? "" : p.startsWith(CWD + "/") ? p.slice(CWD.length + 1) : p);
	const run = (words: string[], opts: Partial<RunWordsInput> = {}) =>
		runWords({
			words,
			cwd: CWD,
			print: (l) => lines.push(l),
			logger: noopLogger,
			exec,
			readFile: (p) => {
				const content = files[rel(p)];
				if (content === undefined) throw new Error(`ENOENT: ${p}`);
				return content;
			},
			fileExists: (p) => files[rel(p)] !== undefined,
			listDir: () => Object.keys(files).filter((f) => !f.includes("/")),
			lookPath: (_cwd, bin) => (bin === "prettier" ? "/bin/prettier" : null),
			...overrides,
			...opts,
		});
	return { run, exec, lines };
}

describe("runWords — a suite", () => {
	it("runs the leaves the repo lists, in registry order, whatever the order of the manifest", () => {
		const { run, exec } = setup({
			"package.json": PKG,
			"turbo.json": TURBO(["typecheck", "lint:code"]),
		});
		const report = run(["lint"], { config: { tasks: ["lint:data", "lint:code", "typecheck"] } });
		expect(report).toMatchObject({ status: "ok", jobs: [{ task: "lint:code" }, { task: "lint:data" }] });
		// lint:code through turbo (found under its old name), lint:data is yamllint, absent here: skipped.
		expect(exec).toHaveBeenCalledWith("turbo", ["run", "lint:code"], { cwd: CWD });
	});

	it("does not run a leaf the repo does not list", () => {
		const { run } = setup({ "package.json": PKG });
		const report = run(["test"], { config: { tasks: ["test:unit"] }, dryRun: true });
		expect((report as { jobs: unknown[] }).jobs).toHaveLength(1);
	});

	it("accepts the old names in the manifest", () => {
		const { run } = setup({ "package.json": PKG });
		const report = run(["scan"], { config: { tasks: ["scan:secrets"] } });
		expect((report as { jobs: Array<{ task: string }> }).jobs.map((j) => j.task)).toEqual(["scan:secrets"]);
	});

	it("says so when the repo lists none of the suite's leaves", () => {
		const { run, lines } = setup({ "package.json": PKG });
		expect(run(["test"], { config: { tasks: ["typecheck"] } })).toEqual({ status: "unknown", jobs: [] });
		expect(run(["test"])).toEqual({ status: "unknown", jobs: [] });
		expect(lines[0]).toBe(
			"✗ no test tasks in this repo's config (the leaves are test:unit, test:visual, test:perf)"
		);
	});

	it("refuses arguments that belong to one leaf when the suite has several", () => {
		const { run, exec, lines } = setup({ "package.json": PKG });
		const config = { tasks: ["lint:code", "lint:data"] };
		expect(run(["lint", "code2"], { config })).toEqual({ status: "fail", jobs: [] });
		expect(run(["lint"], { config, passthrough: ["--fix"] })).toEqual({ status: "fail", jobs: [] });
		expect(run(["lint"], { config, check: true })).toEqual({ status: "fail", jobs: [] });
		expect(lines[0]).toContain('"code2" applies to one leaf, not to the 2 leaves of the suite');
		expect(exec).not.toHaveBeenCalled();
	});

	it("forwards arguments to the only leaf the repo lists", () => {
		const { run, exec } = setup({ "package.json": PKG, "turbo.json": TURBO(["lint:code"]) });
		run(["lint"], { config: { tasks: ["lint:code"] }, passthrough: ["--fix"] });
		expect(exec).toHaveBeenCalledWith("turbo", ["run", "lint:code", "--", "--fix"], {
			cwd: CWD,
		});
	});

	it("runs the validate suite's configured leaves", () => {
		const specs = [process.argv[1], "probe", "specs", "check"];
		const docs = [process.argv[1], "probe", "docs", "validate"];
		const both = setup({ "package.json": PKG });
		both.run(["validate"], { config: { tasks: ["validate:specs", "validate:docs"] } });
		expect(both.exec.mock.calls.map((c) => c[1])).toEqual([specs, docs]);
		const one = setup({ "package.json": PKG });
		one.run(["validate"], { config: { tasks: ["validate:docs"] } });
		expect(one.exec.mock.calls.map((c) => c[1])).toEqual([docs]);
	});

	it("runs the measure suite's configured leaves", () => {
		const docs = [process.argv[1], "probe", "docs", "coverage"];
		const { run, exec } = setup({ "package.json": PKG });
		run(["measure"], { config: { tasks: ["measure:docs"] } });
		expect(exec.mock.calls.map((c) => c[1])).toEqual([docs]);
		exec.mockClear();
		run(["measure", "docs"], { config: { tasks: ["measure:docs", "measure:bundle"] } });
		expect(exec.mock.calls.map((c) => c[1])).toEqual([docs]);
	});

	it("from a package directory runs only the package-scoped leaves, for that package, and reports the rest", () => {
		const files = { "package.json": PKG, "../turbo.json": "{}" };
		const { run, exec } = setup(files, {
			cwd: "/repo/pkgs/a",
			fileExists: (p) => p === "/repo/pkgs/a/package.json" || p === "/repo/turbo.json",
			readFile: () => TURBO(["test:unit"]),
		});
		const report = run(["test"]) as { jobs: Array<{ task: string; status: string; message?: string }> };
		expect(report.jobs).toEqual([
			{ task: "test:visual", status: "skip", message: "skipped (repo-wide, run from the root)" },
			{ task: "test:perf", status: "skip", message: "skipped (repo-wide, run from the root)" },
			expect.objectContaining({ task: "test:unit" }),
		]);
		// the turbo workspace is above this directory, so the leaf runs its own tool here
		expect(exec).toHaveBeenCalledWith(expect.stringMatching(/vitest$/), ["run", "--coverage"], {
			cwd: "/repo/pkgs/a",
		});
	});
});

describe("runWords — a task", () => {
	it("`test unit` and `test:unit` are one call, and what is left is the job argument", () => {
		const { run, exec } = setup({ "package.json": PKG, "turbo.json": TURBO(["test:unit"]) });
		run(["test", "unit"]);
		run(["test:unit"]);
		expect(exec).toHaveBeenCalledTimes(2);
		expect(exec.mock.calls[0]).toEqual(exec.mock.calls[1]);
		run(["test", "unit", "storybook"], { passthrough: ["--watch"] });
		expect(exec).toHaveBeenLastCalledWith("turbo", ["run", "test:unit", "--", "storybook", "--watch"], {
			cwd: CWD,
		});
	});

	it("runs a hyphen compound spelled any of three ways", () => {
		const { run, lines } = setup({ "package.json": PKG });
		for (const words of [["deploy-preview"], ["deploy:preview"], ["deploy", "preview"]]) {
			expect(run(words)).toMatchObject({
				status: "skip",
				message: "no local equivalent for deploy-preview — enforced in CI",
			});
		}
		expect(lines).toHaveLength(3);
	});

	it("`format` writes, and `--check` is the read-only form that no package script stands in for", () => {
		const { run, exec } = setup({
			"package.json": JSON.stringify({ scripts: { format: "prettier --write . --log-level warn" } }),
		});
		run(["format"]);
		expect(exec).toHaveBeenLastCalledWith(expect.stringMatching(/pnpm$/), ["run", "format"], { cwd: CWD });
		run(["format"], { check: true });
		expect(exec).toHaveBeenLastCalledWith(expect.stringMatching(/prettier$/), ["--check", "."], { cwd: CWD });
		run(["format", "--check"]);
		expect(exec).toHaveBeenLastCalledWith(expect.stringMatching(/prettier$/), ["--check", "."], { cwd: CWD });
	});

	it("an old dotted name is an unknown task, names the task ids and runs nothing", () => {
		const { run, exec, lines } = setup({ "package.json": PKG, "turbo.json": TURBO(["build"]) });
		for (const old of ["delivery.build", "sourceQuality.formatting", "platform.repoValidation"]) {
			lines.length = 0;
			const report = run([old]);
			expect(report).toMatchObject({ status: "unknown" });
			expect(lines.join("\n")).toMatch(
				new RegExp(`unknown task "${old.replace(".", "\\.")}" \\(the task ids are test:unit, `)
			);
		}
		expect(exec).not.toHaveBeenCalled();
	});

	it("an old intent-group name is an unknown task too: run a suite (test, lint, scan) or a task id", () => {
		const { run, exec } = setup({ "package.json": PKG });
		const report = run(["sourceQuality"], { config: { tasks: ["lint:data", "test:unit"] }, dryRun: true });
		expect(report).toMatchObject({ status: "unknown" });
		expect(exec).not.toHaveBeenCalled();
	});

	it("a name that is nothing is still run when the repo has a script of that name, else it is unknown", () => {
		const { run, exec } = setup({ "package.json": JSON.stringify({ scripts: { codegen: "node gen.mjs" } }) });
		expect(run(["codegen", "now"], { config: { tasks: ["typecheck"] } }).status).toBe("ok");
		expect(exec).toHaveBeenCalledWith(expect.stringMatching(/pnpm$/), ["run", "codegen", "--", "now"], {
			cwd: CWD,
		});
		expect(run(["nope"]).status).toBe("unknown");
	});

	it("passes --filter, --affected, --base and --required to the task", () => {
		const { run, exec } = setup({ "package.json": PKG, "turbo.json": TURBO(["build"]) });
		run(["build"], { filter: "web", affected: true, base: "abc", env: {} });
		expect(exec).toHaveBeenCalledWith("turbo", ["run", "build", "--filter=web", "--affected"], {
			cwd: CWD,
			env: { TURBO_SCM_BASE: "abc" },
		});
		expect(run(["lint:commits"], { required: true, config: undefined }).status).toBe("skip");
	});
});

describe("runWords: the with: inputs of a task that plans its command from them", () => {
	const lookPath = (_cwd: string, bin: string) => (bin === "spectral" ? "/repo/node_modules/.bin/spectral" : null);
	const config = { tasks: [{ name: "lint:openapi", with: { spec: "api/openapi.json" } }, "lint:data"] };

	it("hands a named task its inputs", () => {
		const { run, exec } = setup({ "package.json": PKG }, { lookPath });
		expect(run(["lint", "openapi"], { config }).status).toBe("ok");
		expect(exec.mock.calls[0]![0]).toBe("sh");
		expect(exec.mock.calls[0]![1][1]).toContain("'api/openapi.json'");
	});

	it("hands a suite's leaf its inputs, and skips it with none", () => {
		const { run, exec } = setup({ "package.json": PKG }, { lookPath });
		run(["lint"], { config });
		expect(exec.mock.calls.some((c) => c[0] === "sh")).toBe(true);
		const bare = setup({ "package.json": PKG }, { lookPath });
		expect(bare.run(["lint", "openapi"], { config: { tasks: ["lint:openapi"] } })).toMatchObject({
			status: "skip",
		});
		expect(bare.exec).not.toHaveBeenCalled();
	});
});
