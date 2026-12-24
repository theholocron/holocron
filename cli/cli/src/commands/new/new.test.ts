import { mkdir, mkdtemp, rm, writeFile as writeRealFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("node:child_process", () => ({
	execFileSync: vi.fn(),
	spawnSync: vi.fn(() => ({ status: 0, error: undefined })),
}));
const loadSource = vi.hoisted(() => vi.fn());
vi.mock("./load-source/index.js", () => ({ loadSource }));
vi.mock("node:fs", async (importOriginal) => {
	const actual = await importOriginal<typeof import("node:fs")>();
	return { ...actual, existsSync: vi.fn(() => false), mkdirSync: vi.fn(), writeFileSync: vi.fn() };
});

const gitRemote = vi.hoisted(() => ({
	override: undefined as undefined | (() => Promise<{ slug: string } | undefined>),
}));
vi.mock("@theholocron/git-utils", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@theholocron/git-utils")>();
	return {
		...actual,
		readGitRemote: (...args: Parameters<typeof actual.readGitRemote>) =>
			gitRemote.override ? gitRemote.override() : actual.readGitRemote(...args),
	};
});

import { clearCredentials, setCredentials } from "@theholocron/kyber/secrets";
import { fakeLogger } from "@theholocron/observability/testing";

import type { Source } from "../../plugin/index.js";
import type { RepoFromTemplateInput } from "../../plugin/index.js";
import { deriveVariants, generateHolocronConfig, NewError, parseTopics, runNew, validateRepoName } from "./new.js";
import type { RuntimeEnvironment } from "./new.type.js";

// ── Helpers ───────────────────────────────────────────────────────────

interface FakeFile {
	content: string;
	binary?: boolean;
}

function makeFs(files: Record<string, FakeFile> = {}) {
	const written: Record<string, string> = {};

	const readFile = (p: string): string => {
		const f = files[p];
		if (!f) throw new Error(`ENOENT: ${p}`);
		return f.content;
	};

	const writeFile = (p: string, c: string) => {
		written[p] = c;
	};

	const walkFiles = (_dir: string): string[] => Object.keys(files);

	return { readFile, writeFile, walkFiles, written };
}

function makeExec() {
	const calls: Array<{ cmd: string; args: string[]; env?: Record<string, string>; cleanEnv?: boolean }> = [];
	const exec = (cmd: string, args: string[], opts?: { env?: Record<string, string>; cleanEnv?: boolean }) => {
		calls.push({ cmd, args, env: opts?.env, cleanEnv: opts?.cleanEnv });
	};
	return { exec, calls };
}

/** The `source` capability: makes the repository and answers with the URL `git clone` takes. */
const createRepo = vi.fn(async (input: RepoFromTemplateInput) => ({
	fullName: `${input.owner}/${input.name}`,
	cloneUrl: `https://github.com/${input.owner}/${input.name}.git`,
	created: true,
}));
const SOURCE = { key: "source", providerName: "github", createRepoFromTemplate: createRepo } as unknown as Source;

const BASE = {
	type: "cli",
	name: "my-tool",
	cwd: "/workspace",
	source: SOURCE,
	// No test is run inside a git checkout, whatever the machine or an earlier test left `existsSync` answering.
	findCheckout: () => undefined,
	// `runNew()` asks for the admin token before it creates anything (#3052); the tests that look it up say so.
	token: "ghp_base",
	// The repository the command is run from, which the children read the Environments of (#3071).
	repoSlug: async () => "acme/parent",
};

// The admin token is looked up in the environment too: no test depends on the machine that runs it.
beforeEach(() => {
	createRepo.mockClear();
	vi.stubEnv("HOLOCRON_ADMIN_TOKEN", "");
	vi.stubEnv("ADMIN_TOKEN", "");
});
afterEach(() => {
	vi.unstubAllEnvs();
});

// ── validateRepoName ──────────────────────────────────────────────────

describe("validateRepoName", () => {
	it("returns true for valid kebab-case names", () => {
		expect(validateRepoName("my-tool")).toBe(true);
		expect(validateRepoName("a")).toBe(true);
		expect(validateRepoName("my-long-tool-name-123")).toBe(true);
	});

	it("returns an error string for names that do not match kebab-case", () => {
		expect(validateRepoName("MyTool")).toMatch(/kebab-case/);
		expect(validateRepoName("my_tool")).toMatch(/kebab-case/);
		expect(validateRepoName("")).toMatch(/kebab-case/);
		expect(validateRepoName("123-tool")).toMatch(/kebab-case/);
	});
});

// ── parseTopics ───────────────────────────────────────────────────────

describe("parseTopics", () => {
	it("parses comma-separated topics and trims whitespace", () => {
		expect(parseTopics("typescript,nodejs")).toEqual(["typescript", "nodejs"]);
		expect(parseTopics("typescript , nodejs ")).toEqual(["typescript", "nodejs"]);
	});

	it("returns an empty array for undefined or empty input", () => {
		expect(parseTopics(undefined)).toEqual([]);
		expect(parseTopics("")).toEqual([]);
	});

	it("filters out blank segments from extra commas", () => {
		expect(parseTopics(",,,")).toEqual([]);
		expect(parseTopics("a,,b")).toEqual(["a", "b"]);
	});
});

// ── deriveVariants ────────────────────────────────────────────────────

describe("deriveVariants", () => {
	it("produces all six casing forms for a two-word slug", () => {
		const variants = deriveVariants("cli-template", "my-tool");
		const map = Object.fromEntries(variants);
		expect(map["cli-template"]).toBe("my-tool");
		expect(map["cli_template"]).toBe("my_tool");
		expect(map["CLI_TEMPLATE"]).toBe("MY_TOOL");
		expect(map["CliTemplate"]).toBe("MyTool");
		expect(map["cliTemplate"]).toBe("myTool");
		expect(map["Cli Template"]).toBe("My Tool");
	});

	it("deduplicates single-word slugs", () => {
		const variants = deriveVariants("cli", "app");
		const searches = variants.map(([s]) => s);
		const unique = new Set(searches);
		expect(searches.length).toBe(unique.size);
	});

	it("handles three-word slugs", () => {
		const variants = deriveVariants("nextjs-app-template", "my-awesome-project");
		const map = Object.fromEntries(variants);
		expect(map["nextjs-app-template"]).toBe("my-awesome-project");
		expect(map["NEXTJS_APP_TEMPLATE"]).toBe("MY_AWESOME_PROJECT");
		expect(map["NextjsAppTemplate"]).toBe("MyAwesomeProject");
	});
});

// ── runNew — dry-run ──────────────────────────────────────────────────

describe("runNew — dry-run", () => {
	it("returns dry-run status and calls no exec", async () => {
		const { exec, calls } = makeExec();
		const log = fakeLogger();
		const report = await runNew({
			...BASE,
			dryRun: true,
			exec,
			print: () => {},
			logger: log,
		});
		expect(report.status).toBe("dry-run");
		expect(calls).toHaveLength(0);
		expect(log.info).toHaveBeenCalledWith(expect.objectContaining({ template: expect.any(String) }), "new: start");
		expect(log.info).toHaveBeenCalledWith(expect.objectContaining({ status: "dry-run" }), "new: done");
	});

	it("prints what would happen including the template repo", async () => {
		const lines: string[] = [];
		await runNew({
			...BASE,
			description: "A cool tool",
			dryRun: true,
			exec: () => {},
			print: (l) => lines.push(l),
		});
		expect(lines.some((l) => l.includes("theholocron/cli-template"))).toBe(true);
		expect(lines.some((l) => l.includes("theholocron/my-tool"))).toBe(true);
		expect(lines.some((l) => l.includes("A cool tool"))).toBe(true);
	});

	it("says which scope the template's packages move to", async () => {
		const lines: string[] = [];
		await runNew({ ...BASE, org: "acme", dryRun: true, exec: () => {}, print: (l) => lines.push(l) });
		await runNew({
			...BASE,
			org: "acme",
			scope: "@widgets",
			dryRun: true,
			exec: () => {},
			print: (l) => lines.push(l),
		});
		expect(lines).toContain("  Would move the template's packages from @theholocron/ to @acme/");
		expect(lines).toContain("  Would move the template's packages from @theholocron/ to @widgets/");
	});

	it("refuses a scope npm would refuse before it creates anything", async () => {
		const { exec, calls } = makeExec();
		await expect(runNew({ ...BASE, scope: "Not A Scope", exec, print: () => {} })).rejects.toThrow(
			/not an npm scope/
		);
		expect(calls).toHaveLength(0);
	});

	it("prints runtime_environment replacement in dry-run when provided", async () => {
		const lines: string[] = [];
		await runNew({
			...BASE,
			runtimeEnvironment: "browser",
			dryRun: true,
			exec: () => {},
			print: (l) => lines.push(l),
		});
		expect(lines.some((l) => l.includes("<runtime_environment>") && l.includes("browser"))).toBe(true);
	});

	it("clones into the working directory when none is given", async () => {
		const lines: string[] = [];
		await runNew({ ...BASE, cwd: undefined, dryRun: true, exec: () => {}, print: (l) => lines.push(l) });
		expect(lines).toContain(`  Would clone to ${join(process.cwd(), "my-tool")}`);
	});

	it("respects a custom org", async () => {
		const lines: string[] = [];
		await runNew({
			...BASE,
			org: "myorg",
			dryRun: true,
			exec: () => {},
			print: (l) => lines.push(l),
		});
		expect(lines.some((l) => l.includes("myorg/cli-template"))).toBe(true);
		expect(lines.some((l) => l.includes("myorg/my-tool"))).toBe(true);
	});
});

// ── runNew — happy path ───────────────────────────────────────────────

describe("runNew — happy path", () => {
	it("walks the cloned repo with the real file walker, skipping .git, node_modules, dist and .turbo", async () => {
		const { readFileSync } = await import("node:fs");
		const root = await mkdtemp(join(tmpdir(), "holocron-new-walk-"));
		try {
			const repo = join(root, BASE.name);
			for (const dir of ["src", ".git", "node_modules/x", "dist", ".turbo"]) {
				await mkdir(join(repo, dir), { recursive: true });
				await writeRealFile(join(repo, dir, "file.txt"), "cli-template");
			}
			const { exec } = makeExec();
			const { writeFile, written } = makeFs();
			await runNew({
				...BASE,
				cwd: root,
				exec,
				readFile: (p) => readFileSync(p, "utf8"),
				writeFile,
				print: () => {},
			});
			expect(Object.keys(written).filter((p) => p.endsWith("file.txt"))).toEqual([join(repo, "src", "file.txt")]);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});

	it("reads and writes files through the default fs helpers when none are injected", async () => {
		const { mkdirSync, writeFileSync } = await import("node:fs");
		const root = await mkdtemp(join(tmpdir(), "holocron-new-default-fs-"));
		try {
			const repo = join(root, BASE.name);
			await mkdir(join(repo, "src"), { recursive: true });
			await writeRealFile(join(repo, "src", "file.txt"), "cli-template");
			const { exec } = makeExec();
			await runNew({ ...BASE, cwd: root, exec, print: () => {} });
			expect(mkdirSync).toHaveBeenCalledWith(join(repo, "src"), { recursive: true });
			expect(writeFileSync).toHaveBeenCalledWith(join(repo, "src", "file.txt"), "my-tool", "utf-8");
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});

	it("creates the repository through the source capability, then clones it with git", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			"/workspace/my-tool/README.md": { content: "# cli-template\n\nA cli template." },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		expect(calls.some((c) => c.cmd === "gh")).toBe(false);
		const clone = calls.find((c) => c.cmd === "git" && c.args[0] === "clone");
		expect(clone?.args).toEqual(["clone", "https://github.com/theholocron/my-tool.git", "/workspace/my-tool"]);
		const remote = calls.find((c) => c.cmd === "git" && c.args[0] === "remote");
		expect(remote?.args).toEqual(["remote", "set-url", "origin", "https://github.com/theholocron/my-tool.git"]);
		expect(calls.indexOf(clone!)).toBeLessThan(calls.findIndex((c) => c.args[0] === "add"));
	});

	it("patches text files replacing template slug with new name", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": {
				content: JSON.stringify({ name: "@theholocron/cli-template", description: "<description>" }),
			},
			"/workspace/my-tool/README.md": {
				content: "# cli-template\n\nA cli-template project.",
			},
		});

		await runNew({
			...BASE,
			description: "My cool tool",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		expect(written["/workspace/my-tool/README.md"]).toContain("my-tool");
		expect(written["/workspace/my-tool/README.md"]).not.toContain("cli-template");
		expect(written["/workspace/my-tool/package.json"]).toContain("My cool tool");
	});

	it("moves the template's own packages to the scope and keeps the dependencies on ours", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": {
				content: JSON.stringify({
					name: "@theholocron/monorepo-template",
					scripts: { x: "turbo --filter=@theholocron/package-a" },
				}),
			},
			"/workspace/my-tool/packages/a/package.json": {
				content: JSON.stringify({
					name: "@theholocron/package-a",
					devDependencies: { "@theholocron/eslint-config": "catalog:" },
				}),
			},
			"/workspace/my-tool/README.md": {
				content: "https://github.com/theholocron/monorepo-template and @theholocron/package-a",
			},
		});
		await runNew({
			...BASE,
			type: "monorepo",
			scope: "widgets",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});
		expect(written["/workspace/my-tool/package.json"]).toContain("@widgets/my-tool");
		expect(written["/workspace/my-tool/package.json"]).toContain("--filter=@widgets/package-a");
		expect(written["/workspace/my-tool/packages/a/package.json"]).toContain('"@widgets/package-a"');
		expect(written["/workspace/my-tool/packages/a/package.json"]).toContain("@theholocron/eslint-config");
		expect(written["/workspace/my-tool/README.md"]).toBe(
			"https://github.com/theholocron/my-tool and @widgets/package-a"
		);
	});

	it("renames in one pass so a name containing the template slug is not doubled (#3050)", async () => {
		const { exec } = makeExec();
		const dir = "/workspace/node-template-proof-1";
		const { readFile, writeFile, walkFiles, written } = makeFs({
			[`${dir}/package.json`]: { content: JSON.stringify({ name: "@theholocron/node-template" }) },
			[`${dir}/AGENTS.md`]: { content: "# node-template\n\nSee theholocron/node-template and NodeTemplate." },
			[`${dir}/README.md`]: { content: "# Node Template\n\n`@theholocron/node-template`" },
		});

		await runNew({
			...BASE,
			type: "node",
			name: "node-template-proof-1",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		expect(written[`${dir}/package.json`]).toContain("@theholocron/node-template-proof-1");
		expect(written[`${dir}/package.json`]).not.toContain("proof-1-proof-1");
		expect(written[`${dir}/AGENTS.md`]).toBe(
			"# node-template-proof-1\n\nSee theholocron/node-template-proof-1 and NodeTemplateProof1."
		);
		expect(written[`${dir}/README.md`]).toBe("# Node Template Proof 1\n\n`@theholocron/node-template-proof-1`");
	});

	it("detects template slug from cloned package.json", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": {
				content: JSON.stringify({ name: "@theholocron/react-template" }),
			},
			"/workspace/my-tool/src/index.ts": {
				content: "// react-template entry\nexport const ReactTemplate = {};",
			},
		});

		await runNew({
			...BASE,
			type: "react",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		expect(written["/workspace/my-tool/src/index.ts"]).toContain("my-tool");
		expect(written["/workspace/my-tool/src/index.ts"]).not.toContain("react-template");
	});

	it("falls back to derived slug when package.json name is empty", async () => {
		const { existsSync } = await import("node:fs");
		// first call: repoDir doesn't exist → proceed; second call: pkgJsonPath exists → enter try block
		vi.mocked(existsSync).mockReturnValueOnce(false).mockReturnValueOnce(true);

		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "" }) },
			"/workspace/my-tool/README.md": { content: "# cli-template" },
		});
		const lines: string[] = [];

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: (l) => lines.push(l) });

		// Falls back to "<type>-template" slug so "cli-template" appears in the detected slug message
		expect(lines.some((l) => l.includes("cli-template"))).toBe(true);
	});

	it("commits patched files with -s for DCO", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": {
				content: JSON.stringify({ name: "@theholocron/cli-template" }),
			},
			"/workspace/my-tool/README.md": { content: "# cli-template" },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		const commitCall = calls.find((c) => c.cmd === "git" && c.args.includes("commit"));
		expect(commitCall?.args).toContain("-s");
		expect(commitCall?.args).toContain("-m");
		expect(commitCall?.args.join(" ")).toContain("bootstrap from cli-template");
	});

	it("returns fail status when pnpm install throws", async () => {
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});
		const exec = (cmd: string, args: string[]) => {
			if (cmd === "pnpm" && args.includes("install")) throw new Error("disk full");
		};
		const lines: string[] = [];
		const report = await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: (l) => lines.push(l) });
		expect(report.status).toBe("fail");
		expect(report.message).toMatch(/pnpm install failed/);
		expect(lines.some((l) => l.includes("disk full"))).toBe(true);
	});

	it("continues with ok status when holocron setup throws", async () => {
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});
		const exec = (_cmd: string, args: string[]) => {
			if (args.includes("setup")) throw new Error("setup exploded");
		};
		const lines: string[] = [];
		const report = await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: (l) => lines.push(l) });
		expect(report.status).toBe("ok");
		expect(lines.some((l) => l.includes("holocron setup failed"))).toBe(true);
	});

	it("installs packages with the credential variables removed, and no other step does", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({ ...BASE, token: "admin", exec, readFile, writeFile, walkFiles, print: () => {} });
		const installs = calls.filter((c) => c.cmd === "pnpm" && c.args.includes("install"));
		expect(installs.length).toBeGreaterThan(0);
		expect(installs.every((c) => c.cleanEnv === true)).toBe(true);
		// The clone gets a clean environment too: only the token it needs is added back.
		const clone = calls.find((c) => c.args[0] === "clone");
		expect(clone?.cleanEnv).toBe(true);
		const others = calls.filter((c) => !installs.includes(c) && c !== clone);
		expect(others.length).toBeGreaterThan(0);
		expect(others.every((c) => c.cleanEnv === undefined)).toBe(true);
	});

	it("skips pnpm install for a template with no package.json, and still runs sync and setup", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/README.md": { content: "# base-template" },
			"/workspace/my-tool/holocron.config.json": { content: "{}" },
		});
		const lines: string[] = [];

		const report = await runNew({
			...BASE,
			type: "base",
			token: "admin",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: (line) => lines.push(line),
		});
		expect(report.status).toBe("ok");
		expect(calls.some((c) => c.cmd === "pnpm")).toBe(false);
		expect(lines.join("\n")).toContain("No package.json: skipping pnpm install");
		expect(calls.some((c) => c.args.includes("setup"))).toBe(true);
	});

	it("keeps a template's own holocron.config.json and writes no holocron.config.ts next to it", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/holocron.config.json": { content: "{}" },
		});
		const lines: string[] = [];

		await runNew({ ...BASE, type: "base", exec, readFile, writeFile, walkFiles, print: (l) => lines.push(l) });
		expect(Object.keys(written).some((file) => file.endsWith("holocron.config.ts"))).toBe(false);
		expect(lines.join("\n")).toContain("Kept holocron.config.json");
	});

	it("gives the repository its own description in the API call, and none when there is none", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({});
		await runNew({ ...BASE, description: "My tool", exec, readFile, writeFile, walkFiles, print: () => {} });
		expect(createRepo).toHaveBeenLastCalledWith(expect.objectContaining({ description: "My tool" }));
		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });
		expect(createRepo.mock.calls.at(-1)?.[0].description).toBeUndefined();
	});

	it("keeps a template's own holocron.config.ts and sets only its repo fields", async () => {
		const { exec } = makeExec();
		const config = [
			"export default defineConfig({",
			`\tdescription: "<description>",`,
			`\trepo: {`,
			`\t\tname: "theholocron/cli-template",`,
			`\t},`,
			`\ttasks: ["lint:unused"],`,
			"});",
			"",
		].join("\n");
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/holocron.config.ts": { content: config },
		});
		const lines: string[] = [];
		await runNew({
			...BASE,
			description: "My tool",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: (l) => lines.push(l),
		});
		const out = written["/workspace/my-tool/holocron.config.ts"];
		expect(out).toContain(`tasks: ["lint:unused"],`);
		expect(out).toContain(`name: "theholocron/my-tool",`);
		expect(out).toContain(`description: "My tool",`);
		expect(lines.join("\n")).toContain("Kept holocron.config.ts");
	});

	it("fails and names the field when a template's holocron.config.ts has no line for it", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/holocron.config.ts": { content: "export default {};\n" },
		});
		const err = await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} }).catch(
			(e: unknown) => e
		);
		expect(err).toBeInstanceOf(NewError);
		expect((err as NewError).message).toMatch(/holocron\.config\.ts of the template: cannot find `name`/);
	});

	it("still generates holocron.config.ts for a template that has no JSON config", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });
		expect(Object.keys(written).some((file) => file.endsWith("holocron.config.ts"))).toBe(true);
	});

	it("runs pnpm install and holocron setup unless --no-verify", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });
		expect(calls.some((c) => c.cmd === "pnpm" && c.args.includes("install"))).toBe(true);
		expect(calls.some((c) => c.args.includes("setup"))).toBe(true);
	});

	it("skips pnpm install and holocron setup when noVerify is true", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({ ...BASE, noVerify: true, exec, readFile, writeFile, walkFiles, print: () => {} });
		expect(calls.some((c) => c.cmd === "pnpm" && c.args.includes("install"))).toBe(false);
		expect(calls.some((c) => c.args.includes("setup"))).toBe(false);
	});

	it("returns ok status with repoDir and filesPatched", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			"/workspace/my-tool/README.md": { content: "# cli-template" },
		});

		const report = await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });
		expect(report.status).toBe("ok");
		expect(report.repoDir).toBe("/workspace/my-tool");
		expect(report.filesPatched).toHaveLength(2);
	});
});

// ── runNew — org replacement ──────────────────────────────────────────

describe("runNew — org/slug replacement", () => {
	it("replaces theholocron/<slug> with <org>/<name> in file content", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": {
				content: JSON.stringify({ name: "@theholocron/cli-template" }),
			},
			"/workspace/my-tool/README.md": {
				content: "bugs: https://github.com/theholocron/cli-template/issues",
			},
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		expect(written["/workspace/my-tool/README.md"]).toContain("theholocron/my-tool");
		expect(written["/workspace/my-tool/README.md"]).not.toContain("theholocron/cli-template");
	});

	it("replaces org in scoped package name when org differs from theholocron", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": {
				content: JSON.stringify({ name: "@theholocron/cli-template" }),
			},
		});

		await runNew({ ...BASE, org: "acme", exec, readFile, writeFile, walkFiles, print: () => {} });

		const pkg = JSON.parse(written["/workspace/my-tool/package.json"]!);
		expect(pkg.name).toBe("@acme/my-tool");
	});

	it("does not replace @theholocron/ in devDependency package names", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": {
				content: JSON.stringify({
					name: "@theholocron/cli-template",
					devDependencies: { "@theholocron/eslint-config": "^1.0.0" },
				}),
			},
		});

		await runNew({ ...BASE, org: "acme", exec, readFile, writeFile, walkFiles, print: () => {} });

		const pkg = JSON.parse(written["/workspace/my-tool/package.json"]!);
		expect(pkg.devDependencies["@theholocron/eslint-config"]).toBe("^1.0.0");
	});
});

// ── runNew — error cases ──────────────────────────────────────────────

describe("runNew — errors", () => {
	it("throws NewError when repoDir already exists", async () => {
		const { existsSync } = await import("node:fs");
		vi.mocked(existsSync).mockReturnValueOnce(true);

		await expect(
			runNew({ ...BASE, exec: () => {}, readFile: () => "", walkFiles: () => [], print: () => {} })
		).rejects.toThrow(NewError);
	});

	it("throws NewError when the repository cannot be created, and clones nothing", async () => {
		const { exec, calls } = makeExec();
		createRepo.mockRejectedValueOnce(new Error("my-tool already exists; it was not touched"));
		const err = await runNew({ ...BASE, exec, print: () => {} }).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NewError);
		expect((err as NewError).message).toMatch(/creating theholocron\/my-tool failed: .*already exists/);
		expect(calls).toEqual([]);
	});

	it("says the repository exists and how to clone it when git clone fails", async () => {
		const err = await runNew({
			...BASE,
			exec: (cmd) => {
				if (cmd === "git") throw new Error("could not resolve host");
			},
			print: () => {},
		}).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NewError);
		expect((err as NewError).message).toMatch(
			/theholocron\/my-tool was created, but cloning it failed: could not resolve host.*git clone https:\/\/github\.com\/theholocron\/my-tool\.git/
		);
	});

	it("stops on a clone with no commit, before it renames anything, and says how to clone it by hand (#3064)", async () => {
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});
		const err = await runNew({
			...BASE,
			exec: (cmd, args) => {
				if (cmd === "git" && args[0] === "cat-file") throw new Error("fatal: Not a valid object name HEAD");
			},
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		}).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NewError);
		expect((err as NewError).message).toMatch(/was created, but cloning it failed: the clone has no commit/);
		expect((err as NewError).message).toContain("git clone https://github.com/theholocron/my-tool.git");
		expect(written).toEqual({});
	});

	it("throws NewError, creating nothing, when the source provider has no createRepoFromTemplate", async () => {
		const { exec, calls } = makeExec();
		const source = { key: "source", providerName: "gitlab" } as unknown as Source;
		const err = await runNew({ ...BASE, source, exec, print: () => {} }).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NewError);
		expect((err as NewError).message).toMatch(/gitlab source provider cannot create a repository from a template/);
		expect(calls).toEqual([]);
	});

	it("throws NewError with the reason when the source provider cannot be loaded", async () => {
		loadSource.mockResolvedValueOnce({ problem: "the `source` provider (github) is not available: no plugin" });
		const { exec, calls } = makeExec();
		const err = await runNew({ ...BASE, source: undefined, exec, print: () => {} }).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NewError);
		expect((err as NewError).message).toMatch(/not available: no plugin/);
		expect(calls).toEqual([]);
	});

	it("loads the github source with the admin token when none is injected", async () => {
		loadSource.mockResolvedValueOnce({ source: SOURCE });
		const { exec } = makeExec();
		const fs = makeFs({});
		await runNew({ ...BASE, source: undefined, token: "ghp_loaded", org: "acme", exec, ...fs, print: () => {} });
		expect(loadSource).toHaveBeenCalledWith({
			org: "acme",
			name: "my-tool",
			cwd: "/workspace",
			token: "ghp_loaded",
		});
	});

	it("refuses a folder inside another git checkout before it creates anything, and names it", async () => {
		const { exec, calls } = makeExec();
		const err = await runNew({ ...BASE, findCheckout: () => "/workspace", exec, print: () => {} }).catch(
			(e: unknown) => e
		);
		expect(err).toBeInstanceOf(NewError);
		expect((err as NewError).message).toMatch(/inside the git checkout `\/workspace`.*--dir/);
		expect(createRepo).not.toHaveBeenCalled();
		expect(calls).toEqual([]);
	});

	it("refuses a folder inside a checkout on a dry run too", async () => {
		const err = await runNew({
			...BASE,
			dryRun: true,
			findCheckout: () => "/workspace",
			exec: () => {},
			print: () => {},
		}).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NewError);
	});

	it("asks the real checkout lookup about the folder the repo goes in when none is injected", async () => {
		const { existsSync } = await import("node:fs");
		vi.mocked(existsSync).mockImplementation((p) => String(p) === "/workspace/.git");
		try {
			const err = await runNew({ ...BASE, findCheckout: undefined, exec: () => {}, print: () => {} }).catch(
				(e: unknown) => e
			);
			expect((err as NewError).message).toMatch(/inside the git checkout `\/workspace`/);
		} finally {
			vi.mocked(existsSync).mockImplementation(() => false);
		}
	});
});

// ── runNew — homepage ─────────────────────────────────────────────────

describe("runNew — homepage placeholder", () => {
	it("replaces <homepage> in template files", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			"/workspace/my-tool/README.md": { content: "Homepage: <homepage>" },
		});

		await runNew({
			...BASE,
			homepage: "https://docs.example.com/my-tool/",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		expect(written["/workspace/my-tool/README.md"]).toContain("https://docs.example.com/my-tool/");
		expect(written["/workspace/my-tool/README.md"]).not.toContain("<homepage>");
	});

	it("skips <homepage> substitution when homepage is not provided", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			"/workspace/my-tool/README.md": { content: "Homepage: <homepage>" },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		expect(written["/workspace/my-tool/README.md"]).toBeUndefined();
	});
});

// ── runNew — template-only block stripping ───────────────────────────

describe("runNew — template-only block stripping", () => {
	it("removes holocron:template-only blocks from all files", async () => {
		const { exec } = makeExec();
		const readme = [
			"# My CLI",
			"",
			"<!-- holocron:template-only -->",
			"## Getting Started",
			"",
			"Clone this template to get started.",
			"<!-- /holocron:template-only -->",
			"",
			"## Installation",
			"",
			"```bash",
			"npm install -g my-cli",
			"```",
		].join("\n");
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			"/workspace/my-tool/README.md": { content: readme },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		expect(written["/workspace/my-tool/README.md"]).not.toContain("holocron:template-only");
		expect(written["/workspace/my-tool/README.md"]).not.toContain("Getting Started");
		expect(written["/workspace/my-tool/README.md"]).toContain("## Installation");
	});

	it("leaves files without template-only blocks unchanged", async () => {
		const { exec } = makeExec();
		const readme = "# My CLI\n\n## Installation\n\nnpm install -g my-cli\n";
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			"/workspace/my-tool/README.md": { content: readme },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		expect(written["/workspace/my-tool/README.md"]).toBeUndefined();
	});
});

// ── runNew — tsconfig.json display update ────────────────────────────

describe("runNew — tsconfig.json display update", () => {
	it("sets root tsconfig display to title-case of the new repo name", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			"/workspace/my-tool/tsconfig.json": { content: '{"display": "CLI Template"}' },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		const tsconfig = JSON.parse(written["/workspace/my-tool/tsconfig.json"]!) as { display: string };
		expect(tsconfig.display).toBe("My Tool");
	});

	it("writes the file the way Prettier lays it out: a short array stays on one line (#3086)", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			"/workspace/my-tool/tsconfig.json": { content: '{"display": "CLI Template", "include": ["src/**/*.ts"]}' },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		expect(written["/workspace/my-tool/tsconfig.json"]).toBe(
			'{\n  "display": "My Tool",\n  "include": ["src/**/*.ts"]\n}\n'
		);
	});

	it("overwrites any existing display value — no placeholder required in templates", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/monorepo-react-template/package.json": {
				content: JSON.stringify({ name: "@theholocron/monorepo-template" }),
			},
			"/workspace/monorepo-react-template/tsconfig.json": {
				content: '{"display": "Monorepo Template"}',
			},
		});

		await runNew({
			...BASE,
			type: "monorepo",
			name: "monorepo-react-template",
			cwd: "/workspace",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		const tsconfig = JSON.parse(written["/workspace/monorepo-react-template/tsconfig.json"]!) as {
			display: string;
		};
		expect(tsconfig.display).toBe("Monorepo React Template");
	});

	it("leaves tsconfig files without a display field unchanged", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			"/workspace/my-tool/tsconfig.json": { content: '{"extends": "@theholocron/tsconfig/node-lts"}' },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		expect(written["/workspace/my-tool/tsconfig.json"]).toBeUndefined();
	});
});

// ── runNew — description block replacement ────────────────────────────

describe("runNew — description block replacement", () => {
	it("replaces content inside <!-- holocron:description --> markers", async () => {
		const { exec } = makeExec();
		const readme = [
			"# my-tool",
			"",
			"<!-- holocron:description -->",
			"Old template description from the source repo.",
			"<!-- /holocron:description -->",
			"",
			"## Installation",
		].join("\n");
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			"/workspace/my-tool/README.md": { content: readme },
		});

		await runNew({
			...BASE,
			description: "A fast CLI tool for X",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		expect(written["/workspace/my-tool/README.md"]).toContain("A fast CLI tool for X");
		expect(written["/workspace/my-tool/README.md"]).not.toContain("Old template description");
		// A blank line on each side, which is what Prettier leaves (#3086).
		expect(written["/workspace/my-tool/README.md"]).toContain(
			"<!-- holocron:description -->\n\nA fast CLI tool for X\n\n<!-- /holocron:description -->"
		);
		expect(written["/workspace/my-tool/README.md"]).toContain("<!-- holocron:description -->");
		expect(written["/workspace/my-tool/README.md"]).toContain("<!-- /holocron:description -->");
	});

	it("leaves the markers intact when description is undefined", async () => {
		const { exec } = makeExec();
		const readme = "<!-- holocron:description -->\nOld.\n<!-- /holocron:description -->\n";
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			"/workspace/my-tool/README.md": { content: readme },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		// No description → no change → file not written
		expect(written["/workspace/my-tool/README.md"]).toBeUndefined();
	});
});

// ── runNew — visibility goes in the API call ──────────────────────────

describe("runNew — visibility and template of the API call", () => {
	const run = (over = {}) => {
		const { exec, calls } = makeExec();
		const fs = makeFs({ "/workspace/my-tool/package.json": { content: "{}" } });
		return runNew({ ...BASE, exec, ...fs, print: () => {}, ...over }).then(() => calls);
	};

	it("makes it public when openSource is true", async () => {
		const calls = await run({ openSource: true });
		expect(createRepo).toHaveBeenCalledWith(expect.objectContaining({ private: false }));
		expect(calls.some((c) => c.cmd === "gh")).toBe(false);
	});

	it("makes it private when openSource is false or not said", async () => {
		await run({ openSource: false });
		await run();
		expect(createRepo.mock.calls.map((c) => c[0].private)).toEqual([true, true]);
	});

	it("names the template of the org and the owner of the new repository", async () => {
		await run({ org: "acme" });
		expect(createRepo).toHaveBeenCalledWith({
			template: "acme/cli-template",
			owner: "acme",
			name: "my-tool",
			private: true,
			description: undefined,
		});
	});
});

// ── runNew — isTemplate flag ──────────────────────────────────────────

describe("runNew — isTemplate flag", () => {
	it("calls gh repo edit --template=true when isTemplate is true", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({ ...BASE, isTemplate: true, exec, readFile, writeFile, walkFiles, print: () => {} });

		const templateCall = calls.find(
			(c) => c.cmd === "gh" && c.args.includes("edit") && c.args.includes("--template=true")
		);
		expect(templateCall).toBeDefined();
		expect(templateCall?.env).toEqual({ GH_TOKEN: "ghp_base" });
		expect(templateCall?.args.join(" ")).not.toContain("ghp_base");
	});

	it("does not call gh repo edit --template when isTemplate is not set", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		const templateCall = calls.find(
			(c) => c.cmd === "gh" && c.args.includes("edit") && c.args.includes("--template=true")
		);
		expect(templateCall).toBeUndefined();
	});
});

// ── runNew — token forwarding to setup ───────────────────────────────

type SpawnResult = ReturnType<typeof import("node:child_process").spawnSync>;

/** Build a spawnSync mock result. */
function keychainResult(token: string | null): SpawnResult {
	return {
		status: token !== null ? 0 : 1,
		stdout: token ?? "",
		stderr: "",
		output: [],
		pid: 0,
		signal: null,
		error: undefined,
	} as SpawnResult;
}

describe("runNew — the children read the credentials of the repository it ran in (#3071)", () => {
	/** The one `sync` and the one `setup` the run starts: a missing or doubled child fails here, not by passing unseen. */
	const children = (calls: Array<{ args: string[]; env?: Record<string, string> }>) => {
		const sync = calls.filter((c) => c.args.includes("sync"));
		const setup = calls.filter((c) => c.args.includes("setup"));
		expect(sync).toHaveLength(1);
		expect(setup).toHaveLength(1);
		return [sync[0]!, setup[0]!];
	};
	const fs = () =>
		makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});
	afterEach(() => {
		gitRemote.override = undefined;
	});

	it("names that repository to sync and setup, since the new one has no Environments yet", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = fs();
		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });
		for (const child of children(calls)) expect(child.env?.["HOLOCRON_CREDENTIALS_REPO"]).toBe("acme/parent");
	});

	it("takes the name from the credentials load", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = fs();
		await runNew({
			...BASE,
			loadCredentials: async () => ({ slug: "acme/from-load" }),
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});
		for (const child of children(calls)) expect(child.env?.["HOLOCRON_CREDENTIALS_REPO"]).toBe("acme/from-load");
	});

	it("loads the credentials providers when --token was passed too", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = fs();
		const load = vi.fn(async () => ({ slug: "acme/from-load" }));
		await runNew({
			...BASE,
			token: "ghp_passed",
			loadCredentials: load,
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});
		expect(load).toHaveBeenCalledTimes(1);
		for (const child of children(calls)) expect(child.env?.["HOLOCRON_CREDENTIALS_REPO"]).toBe("acme/from-load");
	});

	it("names nothing when the repository it ran in cannot be told", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = fs();
		await runNew({
			...BASE,
			repoSlug: async () => {
				throw new Error("no origin");
			},
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});
		for (const child of children(calls)) expect(child.env?.["HOLOCRON_CREDENTIALS_REPO"]).toBeUndefined();
	});

	it("reads the origin remote of that folder itself when no reader is injected", async () => {
		gitRemote.override = async () => ({ slug: "acme/from-git" });
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = fs();
		await runNew({ ...BASE, repoSlug: undefined, exec, readFile, writeFile, walkFiles, print: () => {} });
		for (const child of children(calls)) expect(child.env?.["HOLOCRON_CREDENTIALS_REPO"]).toBe("acme/from-git");
	});

	it("names nothing from a folder with no origin remote", async () => {
		gitRemote.override = async () => undefined;
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = fs();
		await runNew({ ...BASE, repoSlug: undefined, exec, readFile, writeFile, walkFiles, print: () => {} });
		for (const child of children(calls)) expect(child.env?.["HOLOCRON_CREDENTIALS_REPO"]).toBeUndefined();
	});

	it("looks the org and deploy tokens up through the credentials chain, not the keyring alone", async () => {
		setCredentials("1password:acme/parent - dev", {
			HOLOCRON_ORG_TOKEN: "ghp_org",
			HOLOCRON_DEPLOY_TOKEN: "ghp_dep",
		});
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = fs();
		try {
			await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });
		} finally {
			clearCredentials();
		}
		for (const child of children(calls)) {
			expect(child.env?.["HOLOCRON_ORG_TOKEN"]).toBe("ghp_org");
			expect(child.env?.["HOLOCRON_DEPLOY_TOKEN"]).toBe("ghp_dep");
		}
	});
});

describe("runNew — token forwarding to holocron setup", () => {
	it("gives the admin token to setup and sync through their environment, never their command line", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({ ...BASE, token: "ghp_admin", exec, readFile, writeFile, walkFiles, print: () => {} });

		const children = calls.filter((c) => c.args.includes("setup") || c.args.includes("sync"));
		expect(children).toHaveLength(2);
		for (const child of children) {
			expect(child.env?.["HOLOCRON_ADMIN_TOKEN"]).toBe("ghp_admin");
			expect(child.args).not.toContain("--token");
			expect(child.args.join(" ")).not.toContain("ghp_admin");
		}
	});

	it("never prints the admin token, even when the sync fails", async () => {
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});
		const exec = (_cmd: string, args: string[]) => {
			if (args.includes("sync")) throw new Error("exit 1");
		};
		const lines: string[] = [];
		await runNew({
			...BASE,
			token: "ghp_admin",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: (l) => lines.push(l),
		});
		expect(lines.join("\n")).not.toContain("ghp_admin");
	});

	it("takes the admin token from the environment when none is passed, before the keychain", async () => {
		vi.stubEnv("HOLOCRON_ADMIN_TOKEN", "ghp_from_env");
		const { spawnSync } = await import("node:child_process");
		vi.mocked(spawnSync).mockClear();
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({
			...BASE,
			token: undefined,
			loadCredentials: async () => ({}),
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		expect(calls.find((c) => c.args.includes("setup"))?.env?.["HOLOCRON_ADMIN_TOKEN"]).toBe("ghp_from_env");
		const keychainKeys = vi.mocked(spawnSync).mock.calls.map((c) => (c[1] as string[])[4]);
		expect(keychainKeys).not.toContain("github.admin");
	});

	it("runs setup with the started CLI, as sync does, not the first holocron on PATH", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});
		await runNew({
			...BASE,
			token: "t",
			selfCommand: ["/usr/bin/node", "/opt/holocron/cli.mjs"],
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});
		const names = calls.map((c) => `${c.cmd} ${c.args.join(" ")}`);
		expect(names).toContain("/usr/bin/node /opt/holocron/cli.mjs setup");
		expect(calls.some((c) => c.cmd === "holocron")).toBe(false);
	});

	it("looks up all three keychain tokens and injects them when none are in env/input", async () => {
		const { spawnSync } = await import("node:child_process");
		vi.mocked(spawnSync)
			.mockReturnValueOnce(keychainResult("ghp_adminToken")) // github.admin
			.mockReturnValueOnce(keychainResult("ghp_orgToken")) // github.org
			.mockReturnValueOnce(keychainResult("ghp_deployToken")); // github.deploy

		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({
			...BASE,
			token: undefined,
			loadCredentials: async () => ({}),
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		const setupCall = calls.find((c) => c.args.includes("setup"));
		expect(setupCall?.args).not.toContain("--token");
		expect(setupCall?.env?.["HOLOCRON_ADMIN_TOKEN"]).toBe("ghp_adminToken");
		expect(setupCall?.env?.["HOLOCRON_ORG_TOKEN"]).toBe("ghp_orgToken");
		expect(setupCall?.env?.["HOLOCRON_DEPLOY_TOKEN"]).toBe("ghp_deployToken");
	});

	it("skips keychain lookup for org/deploy tokens when already in process.env", async () => {
		const { spawnSync } = await import("node:child_process");
		// Only admin lookup should be called; org + deploy are in env
		vi.mocked(spawnSync).mockReturnValueOnce(keychainResult("ghp_adminToken")); // github.admin only

		const origOrg = process.env["HOLOCRON_ORG_TOKEN"];
		const origDeploy = process.env["HOLOCRON_DEPLOY_TOKEN"];
		process.env["HOLOCRON_ORG_TOKEN"] = "env_org";
		process.env["HOLOCRON_DEPLOY_TOKEN"] = "env_deploy";

		try {
			const { exec, calls } = makeExec();
			const { readFile, writeFile, walkFiles } = makeFs({
				"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
			});

			await runNew({
				...BASE,
				token: undefined,
				loadCredentials: async () => ({}),
				exec,
				readFile,
				writeFile,
				walkFiles,
				print: () => {},
			});

			const setupCall = calls.find((c) => c.args.includes("setup"));
			// Org + deploy are already in env, so should NOT appear in the injected env override
			expect(setupCall?.env?.["HOLOCRON_ORG_TOKEN"]).toBeUndefined();
			expect(setupCall?.env?.["HOLOCRON_DEPLOY_TOKEN"]).toBeUndefined();
		} finally {
			if (origOrg === undefined) delete process.env["HOLOCRON_ORG_TOKEN"];
			else process.env["HOLOCRON_ORG_TOKEN"] = origOrg;
			if (origDeploy === undefined) delete process.env["HOLOCRON_DEPLOY_TOKEN"];
			else process.env["HOLOCRON_DEPLOY_TOKEN"] = origDeploy;
		}
	});

	it("passes env vars through defaultExec when no exec is injected", async () => {
		// This test intentionally omits the `exec` injection so that defaultExec
		// (and therefore execFileSync) is exercised with a non-empty env map.
		const { execFileSync, spawnSync } = await import("node:child_process");
		const { existsSync } = await import("node:fs");
		// The token lookup reads files too (a `.env`), so answer by path, not by call order.
		vi.mocked(existsSync).mockImplementation((p) => String(p).endsWith("package.json"));
		vi.mocked(spawnSync)
			.mockReturnValueOnce(keychainResult("ghp_adminToken")) // github.admin
			.mockReturnValueOnce(keychainResult("ghp_orgToken")) // github.org
			.mockReturnValueOnce(keychainResult("ghp_deployToken")); // github.deploy

		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({
			...BASE,
			token: undefined,
			loadCredentials: async () => ({}),
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		const allCalls = vi.mocked(execFileSync).mock.calls;
		const setupCall = allCalls.find((c) => (c[1] as string[]).includes("setup"));
		expect(setupCall).toBeDefined();
		const opts = setupCall?.[2] as { env?: Record<string, string> };
		expect(opts?.env?.["HOLOCRON_ORG_TOKEN"]).toBe("ghp_orgToken");
		expect(opts?.env?.["HOLOCRON_DEPLOY_TOKEN"]).toBe("ghp_deployToken");
	});

	it("treats an empty keychain answer as no token and stops before anything is created", async () => {
		const { spawnSync } = await import("node:child_process");
		vi.mocked(spawnSync).mockReturnValueOnce({ status: 0, stdout: "" } as SpawnResult); // github.admin → empty
		const { exec, calls } = makeExec();
		const err = await runNew({
			...BASE,
			token: undefined,
			loadCredentials: async () => ({}),
			exec,
			print: () => {},
		}).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NewError);
		expect(calls).toEqual([]);
	});
});

// ── runNew — the admin token comes first (#3052) ──────────────────────

describe("runNew — no admin token", () => {
	const noToken = () => {
		const { exec, calls } = makeExec();
		return { exec, calls };
	};

	it("creates nothing and names the variable, the Environment, the keyring command and --token", async () => {
		const { spawnSync } = await import("node:child_process");
		vi.mocked(spawnSync).mockReturnValueOnce(keychainResult(null)); // github.admin not found
		const { exec, calls } = noToken();
		const lines: string[] = [];
		const err = await runNew({
			...BASE,
			token: undefined,
			loadCredentials: async () => ({ slug: "theholocron/holocron" }),
			exec,
			print: (l) => lines.push(l),
		}).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NewError);
		const message = (err as NewError).message;
		expect(message).toContain("HOLOCRON_ADMIN_TOKEN");
		// The Environments of the repository it is run from, not of the repository being made (#3061).
		expect(message).toContain('"theholocron/holocron - dev"');
		expect(message).toContain('"theholocron/holocron - local"');
		expect(message).not.toContain("my-tool");
		expect(message).toContain("holocron new token github.admin");
		expect(message).toContain("--token");
		expect(calls).toEqual([]);
		expect(createRepo).not.toHaveBeenCalled();
		expect(lines).toEqual([]);
	});

	it("asks for it on a dry run too", async () => {
		const { spawnSync } = await import("node:child_process");
		vi.mocked(spawnSync).mockReturnValueOnce(keychainResult(null));
		const { exec, calls } = noToken();
		const err = await runNew({
			...BASE,
			token: undefined,
			loadCredentials: async () => ({}),
			dryRun: true,
			exec,
			print: () => {},
		}).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NewError);
		expect(calls).toEqual([]);
		expect(createRepo).not.toHaveBeenCalled();
	});

	it("reads the credentials providers of the folder it is run from, before it looks for the token (#3061)", async () => {
		const seen: Array<{ dir: string; org?: string }> = [];
		const { exec } = noToken();
		await runNew({
			...BASE,
			token: undefined,
			configDir: "/checkout",
			org: "acme",
			loadCredentials: async (input) => {
				seen.push({ dir: input.dir, org: input.org });
				setCredentials("1password:acme/holocron - dev", { HOLOCRON_ADMIN_TOKEN: "ghp_from_provider" });
				return {};
			},
			exec,
			dryRun: true,
			print: () => {},
		}).finally(() => clearCredentials());
		expect(seen).toEqual([{ dir: "/checkout", org: "acme" }]);
	});

	it("reads them from the working folder when no config folder is given", async () => {
		const seen: string[] = [];
		await runNew({
			...BASE,
			token: undefined,
			loadCredentials: async (input) => {
				seen.push(input.dir);
				setCredentials("1password:x", { HOLOCRON_ADMIN_TOKEN: "ghp_from_provider" });
				return {};
			},
			dryRun: true,
			print: () => {},
		}).finally(() => clearCredentials());
		expect(seen).toEqual(["/workspace"]);
	});

	it("reads them when a token is passed too, since the children's org and deploy tokens come from them (#3071)", async () => {
		const loadCredentials = vi.fn(async () => ({}));
		const report = await runNew({ ...BASE, token: "ghp_flag", loadCredentials, dryRun: true, print: () => {} });
		expect(loadCredentials).toHaveBeenCalledTimes(1);
		expect(report.status).not.toBe("fail");
	});

	it("loads them itself when none is injected, and a folder with no config is not an error", async () => {
		vi.stubEnv("HOLOCRON_ADMIN_TOKEN", "ghp_from_env");
		const report = await runNew({ ...BASE, token: undefined, dryRun: true, print: () => {} });
		expect(report.status).toBe("dry-run");
	});

	it("goes on with a token on a dry run, and never prints it", async () => {
		const lines: string[] = [];
		const report = await runNew({ ...BASE, token: "ghp_secret", dryRun: true, print: (l) => lines.push(l) });
		expect(report.status).toBe("dry-run");
		expect(lines.join("\n")).not.toContain("ghp_secret");
	});
});

// ── runNew — holocron.config.ts generation ────────────────────────────

describe("runNew — holocron.config.ts", () => {
	it("writes a holocron.config.ts to the new repo dir", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		expect(written["/workspace/my-tool/holocron.config.ts"]).toBeDefined();
		expect(written["/workspace/my-tool/holocron.config.ts"]).toContain("defineConfig");
		expect(written["/workspace/my-tool/holocron.config.ts"]).toContain("withNode()");
	});

	it("includes the vault provider when specified", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
		});

		await runNew({
			...BASE,
			vaultProvider: "doppler",
			vaultProject: "my-tool",
			vaultConfig: "dev",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		const config = written["/workspace/my-tool/holocron.config.ts"];
		expect(config).toContain(`"doppler"`);
		expect(config).toContain(`"my-tool"`);
		expect(config).toContain(`"dev"`);
	});
});

// ── generateHolocronConfig ─────────────────────────────────────────────

describe("generateHolocronConfig", () => {
	it("produces a valid TypeScript module with the composed node preset", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node" });
		expect(out).toContain(`import { defineConfig } from "@theholocron/cli"`);
		expect(out).toContain(`import { compose, withCapabilities } from "@theholocron/cli/presets"`);
		expect(out).toContain(`const { withNode, withTypecheck } = withCapabilities;`);
		expect(out).toContain(`const preset = compose(withNode(), withTypecheck());`);
		expect(out).toMatch(/defineConfig\(\{\n\t\.\.\.preset,/);
	});

	it("carries the task manifest via ...preset so setup can derive checks (#642)", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", org: "theholocron" });
		// `...preset` is the first key — its `.tasks` flows into the config
		expect(out).toMatch(/defineConfig\(\{\n\t\.\.\.preset,/);
		expect(out).not.toContain(`workflows,`);
		expect(out).not.toContain(`const { repo`);
	});

	it("includes description and homepage when provided", () => {
		const out = generateHolocronConfig({
			name: "my-tool",
			type: "node",
			description: "A cool tool",
			homepage: "https://docs.example.com/my-tool/",
		});
		expect(out).toContain(`"A cool tool"`);
		expect(out).toContain(`"https://docs.example.com/my-tool/"`);
	});

	it("spreads topics into the repo object", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", topics: ["typescript", "nodejs"] });
		expect(out).toContain(`topics:`);
		expect(out).toContain(`"typescript"`);
		expect(out).toContain(`"nodejs"`);
		expect(out).toContain(`...preset.repo,`);
	});

	it("omits the repo block entirely when there's nothing to override (...preset carries it)", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", topics: [] });
		expect(out).not.toContain(`repo:`);
		expect(out).not.toContain(`topics:`);
	});

	it("wires in doppler vault with project + config", () => {
		const out = generateHolocronConfig({
			name: "my-tool",
			type: "node",
			vaultProvider: "doppler",
			vaultProject: "my-tool",
			vaultConfig: "dev",
		});
		expect(out).toContain(`["doppler",`);
		expect(out).toContain(`"my-tool"`);
		expect(out).toContain(`"dev"`);
		expect(out).toContain(`...preset.providers,`);
	});

	it("defaults vault project to the repo name when not specified", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", vaultProvider: "doppler" });
		expect(out).toContain(`"my-tool"`);
	});

	it("wires in 1password vault", () => {
		const out = generateHolocronConfig({
			name: "my-tool",
			type: "node",
			vaultProvider: "1password",
			vaultProject: "My Vault",
		});
		expect(out).toContain(`["1password",`);
		expect(out).toContain(`"My Vault"`);
	});

	it("wires in infisical vault", () => {
		const out = generateHolocronConfig({
			name: "my-tool",
			type: "node",
			vaultProvider: "infisical",
			vaultProject: "my-proj",
		});
		expect(out).toContain(`["infisical",`);
		expect(out).toContain(`"my-proj"`);
	});

	it("wires in vercel deployment", () => {
		const out = generateHolocronConfig({
			name: "my-tool",
			type: "node",
			deploymentProvider: "vercel",
		});
		expect(out).toContain(`deployment: "vercel"`);
	});

	it("sets the agent field when provided", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", agent: "claude" });
		expect(out).toContain(`agent: "claude"`);
	});

	it("omits the agent field when none", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", agent: "none" });
		expect(out).not.toContain(`agent:`);
	});

	it("omits the providers block when no vault or deployment is selected (...preset carries it)", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", vaultProvider: "none" });
		expect(out).not.toContain(`providers:`);
	});

	it("generates full explicit repo block when org is provided", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", org: "theholocron" });
		expect(out).toContain(`name: "theholocron/my-tool"`);
		expect(out).toContain(`teams: [{ slug: "gatekeepers", permission: "maintain" }]`);
		expect(out).toContain(`topics:`);
		expect(out).toContain(`...preset.repo,`);
	});

	it("includes protection override when not strict", () => {
		const out = generateHolocronConfig({
			name: "my-tool",
			type: "node",
			org: "theholocron",
			protection: "balanced",
		});
		expect(out).toContain(`protection: "balanced"`);
	});

	it("omits protection override when strict (preset default)", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", org: "theholocron", protection: "strict" });
		expect(out).not.toContain(`protection:`);
	});

	it("includes properties overrides for open_source false", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", org: "theholocron", openSource: false });
		expect(out).toContain(`open_source: false`);
	});

	it("includes properties overrides for uses_external_packages false", () => {
		const out = generateHolocronConfig({
			name: "my-tool",
			type: "node",
			org: "theholocron",
			usesExternalPackages: false,
		});
		expect(out).toContain(`uses_external_packages: false`);
	});

	it("emits skills array when provided", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", skills: ["git-safety", "pr-workflow"] });
		expect(out).toContain(`skills: ["git-safety","pr-workflow"]`);
	});

	it("omits skills when empty", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", skills: [] });
		expect(out).not.toContain(`skills:`);
	});

	it("emits a properties override for non-node runtime environments", () => {
		const cases: RuntimeEnvironment[] = ["browser", "universal", "none"];
		for (const env of cases) {
			const out = generateHolocronConfig({ name: "my-tool", type: "node", runtimeEnvironment: env });
			expect(out).toContain(`runtime_environment: "${env}"`);
			expect(out).toContain(`...preset.repo?.properties`);
			expect(out).toContain(`...preset.repo,`);
		}
	});

	it("omits the repo block when runtimeEnvironment is node (no override needed)", () => {
		const out = generateHolocronConfig({ name: "my-tool", type: "node", runtimeEnvironment: "node" });
		expect(out).not.toContain(`repo:`);
		expect(out).not.toContain(`runtime_environment`);
	});

	it("combines topics and runtimeEnvironment in the repo block", () => {
		const out = generateHolocronConfig({
			name: "my-tool",
			type: "node",
			topics: ["typescript"],
			runtimeEnvironment: "browser",
		});
		expect(out).toContain(`topics:`);
		expect(out).toContain(`...preset.repo,`);
		expect(out).toContain(`runtime_environment: "browser"`);
	});
});

// ── runNew — runtime_environment placeholder ──────────────────────────

describe("runNew — runtime_environment placeholder", () => {
	it("replaces <runtime_environment> in template files", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/base-template" }) },
			"/workspace/my-tool/holocron.config.json": {
				content: JSON.stringify({ runtime_environment: "<runtime_environment>" }),
			},
		});

		await runNew({
			...BASE,
			type: "base",
			runtimeEnvironment: "none",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		expect(written["/workspace/my-tool/holocron.config.json"]).toContain('"none"');
		expect(written["/workspace/my-tool/holocron.config.json"]).not.toContain("<runtime_environment>");
	});

	it("skips <runtime_environment> substitution when not provided", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/base-template" }) },
			"/workspace/my-tool/holocron.config.json": {
				content: JSON.stringify({ runtime_environment: "<runtime_environment>" }),
			},
		});

		await runNew({ ...BASE, type: "base", exec, readFile, writeFile, walkFiles, print: () => {} });

		expect(written["/workspace/my-tool/holocron.config.json"]).toBeUndefined();
	});
});

// ── runNew — package.json direct field write ──────────────────────────

describe("runNew — package.json direct field write", () => {
	it("writes description directly to package.json even when template has no placeholder", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": {
				content: JSON.stringify({ name: "@theholocron/cli-template", description: "Original description" }),
			},
		});

		await runNew({
			...BASE,
			description: "My new description",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		const pkg = JSON.parse(written["/workspace/my-tool/package.json"]!);
		expect(pkg.description).toBe("My new description");
	});

	it("writes homepage directly to package.json even when template has no placeholder", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": {
				content: JSON.stringify({ name: "@theholocron/cli-template", homepage: "https://old.example.com/" }),
			},
		});

		await runNew({
			...BASE,
			homepage: "https://docs.example.com/my-tool/",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		const pkg = JSON.parse(written["/workspace/my-tool/package.json"]!);
		expect(pkg.homepage).toBe("https://docs.example.com/my-tool/");
	});

	it("writes both description and homepage in a single package.json update", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": {
				content: JSON.stringify({ name: "@theholocron/cli-template" }),
			},
		});

		await runNew({
			...BASE,
			description: "My tool",
			homepage: "https://docs.example.com/my-tool/",
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});

		const pkg = JSON.parse(written["/workspace/my-tool/package.json"]!);
		expect(pkg.description).toBe("My tool");
		expect(pkg.homepage).toBe("https://docs.example.com/my-tool/");
	});

	it("skips the direct write when neither description nor homepage is provided", async () => {
		const { exec } = makeExec();
		const original = JSON.stringify({ name: "@theholocron/cli-template", description: "Untouched" });
		const { readFile, writeFile, walkFiles, written } = makeFs({
			"/workspace/my-tool/package.json": { content: original },
		});

		await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: () => {} });

		// package.json may have been written by slug patching, but description must be untouched
		const pkg = JSON.parse(written["/workspace/my-tool/package.json"] ?? original);
		expect(pkg.description).toBe("Untouched");
	});

	it("does not throw when package.json contains invalid JSON", async () => {
		const { exec } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs({
			"/workspace/my-tool/package.json": { content: "not valid json {{{" },
		});

		await expect(
			runNew({
				...BASE,
				description: "My tool",
				exec,
				readFile,
				writeFile,
				walkFiles,
				print: () => {},
			})
		).resolves.not.toThrow();
	});
});

// ── runNew — holocron sync after the rename ──────────────────────────

describe("runNew — holocron sync", () => {
	const pkg = {
		"/workspace/my-tool/package.json": { content: JSON.stringify({ name: "@theholocron/cli-template" }) },
	};
	const SELF = ["/usr/bin/node", "/opt/holocron/cli.mjs"];
	const MANUAL = "cd /workspace/my-tool && holocron sync";

	it("runs the sync of the started CLI in the new repo, between install and setup, with the admin token", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs(pkg);
		await runNew({
			...BASE,
			token: "ghp_admin",
			selfCommand: SELF,
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});
		const names = calls.map((c) => `${c.cmd} ${c.args.join(" ")}`);
		const syncAt = names.indexOf("/usr/bin/node /opt/holocron/cli.mjs sync");
		expect(syncAt).toBeGreaterThan(names.indexOf("pnpm install"));
		expect(syncAt).toBeLessThan(names.findIndex((n) => n.endsWith(" setup")));
	});

	it("runs the last pnpm install after sync and setup, the steps that edit package.json (#3008)", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs(pkg);
		await runNew({
			...BASE,
			token: "ghp_admin",
			selfCommand: SELF,
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: () => {},
		});
		const names = calls.map((c) => `${c.cmd} ${c.args.join(" ")}`);
		const installs = names.flatMap((n, i) => (n === "pnpm install" ? [i] : []));
		expect(installs).toHaveLength(2);
		expect(installs[1]).toBeGreaterThan(names.indexOf("/usr/bin/node /opt/holocron/cli.mjs sync"));
		expect(installs[1]).toBeGreaterThan(names.findIndex((n) => n.endsWith(" setup")));
		expect(installs[1]).toBe(names.length - 1);
	});

	it("warns with the command to run by hand when the second install fails, and stays ok", async () => {
		const { readFile, writeFile, walkFiles } = makeFs(pkg);
		let installs = 0;
		const exec = (cmd: string, args: string[]) => {
			if (cmd === "pnpm" && args.includes("install") && ++installs === 2) throw new Error("registry down");
		};
		const lines: string[] = [];
		const report = await runNew({ ...BASE, exec, readFile, writeFile, walkFiles, print: (l) => lines.push(l) });
		expect(report.status).toBe("ok");
		expect(
			lines.some((l) => l.includes("registry down") && l.includes("cd /workspace/my-tool && pnpm install"))
		).toBe(true);
	});

	it("defaults to this process's own binary and entry file", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs(pkg);
		await runNew({ ...BASE, token: "ghp_admin", exec, readFile, writeFile, walkFiles, print: () => {} });
		const sync = calls.find((c) => c.args.includes("sync"));
		expect(sync?.cmd).toBe(process.execPath);
		expect(sync?.args[0]).toBe(process.argv[1]);
	});

	it("warns with the command to run by hand when the sync fails, and stays ok", async () => {
		const { readFile, writeFile, walkFiles } = makeFs(pkg);
		const calls: string[][] = [];
		const exec = (_cmd: string, args: string[]) => {
			calls.push(args);
			if (args.includes("sync")) throw new Error("exit 1");
		};
		const lines: string[] = [];
		const report = await runNew({
			...BASE,
			token: "ghp_admin",
			selfCommand: SELF,
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: (l) => lines.push(l),
		});
		expect(report.status).toBe("ok");
		expect(lines.some((l) => l.includes("holocron sync failed") && l.includes(MANUAL))).toBe(true);
		expect(calls.some((a) => a.includes("setup"))).toBe(true);
	});

	it("does not sync with --no-verify and lists it as a next step", async () => {
		const { exec, calls } = makeExec();
		const { readFile, writeFile, walkFiles } = makeFs(pkg);
		const lines: string[] = [];
		await runNew({
			...BASE,
			token: "t",
			noVerify: true,
			selfCommand: SELF,
			exec,
			readFile,
			writeFile,
			walkFiles,
			print: (l) => lines.push(l),
		});
		expect(calls.some((c) => c.args.includes("sync"))).toBe(false);
		expect(lines.some((l) => l.includes("3. holocron sync"))).toBe(true);
		expect(lines.some((l) => l.includes("5. pnpm install"))).toBe(true);
		expect(lines.some((l) => l.includes("6. git push"))).toBe(true);
	});

	it("dry run says it would sync, and not with --no-verify", async () => {
		const lines: string[] = [];
		await runNew({ ...BASE, dryRun: true, print: (l) => lines.push(l) });
		expect(lines).toContain("  Would run holocron sync in /workspace/my-tool");
		const quiet: string[] = [];
		await runNew({ ...BASE, dryRun: true, noVerify: true, print: (l) => quiet.push(l) });
		expect(quiet.some((l) => l.includes("holocron sync"))).toBe(false);
	});
});

// ── runNew — the token never leaves the child's environment (#3054) ──

describe("runNew — no token in a log line, an argument or a remote", () => {
	it("keeps the admin token out of every printed line, argument and logged field", async () => {
		const { exec, calls } = makeExec();
		const lines: string[] = [];
		const log = fakeLogger();
		const fs = makeFs({ "/workspace/my-tool/package.json": { content: "{}" } });
		await runNew({ ...BASE, token: "ghp_never_shown", exec, ...fs, logger: log, print: (l) => lines.push(l) });
		expect(lines.join("\n")).not.toContain("ghp_never_shown");
		expect(JSON.stringify(log.info.mock.calls)).not.toContain("ghp_never_shown");
		for (const call of calls) expect(JSON.stringify([call.cmd, call.args])).not.toContain("ghp_never_shown");
		const clone = calls.find((c) => c.args[0] === "clone");
		expect(clone?.env?.["HOLOCRON_CLONE_TOKEN"]).toBe("ghp_never_shown");
	});
});
