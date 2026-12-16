import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const inquirerConfirm = vi.hoisted(() => vi.fn());
vi.mock("@inquirer/prompts", () => ({ confirm: inquirerConfirm }));

import type { LoadedConfig } from "../../../config/index.js";
import { type PluginLoader, type Source, TagConflictError } from "../../../plugin/index.js";
import { blobSha } from "../blob-sha/index.js";
import { runSyncTemplates } from "./run-sync-templates.js";

const ORG = "acme";
let root: string;
let templates: string;

function put(rel: string, content: string) {
	const full = join(templates, rel);
	mkdirSync(dirname(full), { recursive: true });
	writeFileSync(full, content);
}

type RepoFile = string | { mode: "100644" | "100755" | "120000"; content: Buffer };
type RepoFiles = Record<string, RepoFile>;

const sha = (content: Buffer | string) => blobSha(Buffer.from(content));
const modeOf = (f: RepoFile) => (typeof f === "string" ? "100644" : f.mode);
const bytesOf = (f: RepoFile) => (typeof f === "string" ? Buffer.from(f) : f.content);

/**
 * An in-memory `source`: each repo is a map of path to text (or mode and bytes) with a head commit that moves with
 * every `commitFiles`, and each tag the contents it was made at.
 */
function fakeSource(repos: Record<string, RepoFiles>, tags: Record<string, string | undefined> = {}) {
	const log: string[] = [];
	const moving: Record<string, string> = {};
	const heads: Record<string, number> = {};
	const head = (repo?: string) => `c${heads[repo!] ?? 1}`;
	const source = {
		key: "source",
		providerName: "fake",
		readTree: vi.fn(async (repo?: string) => {
			if (!repos[repo!]) throw new Error(`${repo} was not found`);
			return {
				commit: head(repo),
				entries: Object.keys(repos[repo!]!)
					.sort()
					.map((path) => ({
						path,
						mode: modeOf(repos[repo!]![path]!),
						sha: sha(bytesOf(repos[repo!]![path]!)),
					})),
			};
		}),
		commitFiles: vi.fn(
			async (input: {
				repo?: string;
				message: string;
				base?: string;
				changes: Array<{
					path: string;
					mode?: "100644" | "100755" | "120000";
					content?: Buffer;
					remove?: true;
				}>;
			}) => {
				if (input.base && input.base !== head(input.repo))
					throw new Error(`${input.repo}: main moved since it was read`);
				const files = repos[input.repo!]!;
				const said: string[] = [];
				for (const c of input.changes) {
					if (c.remove) {
						said.push(`remove ${c.path}`);
						delete files[c.path];
					} else {
						said.push(`${c.path in files ? "update" : "create"} ${c.path}`);
						files[c.path] = { mode: c.mode!, content: c.content! };
					}
				}
				heads[input.repo!] = (heads[input.repo!] ?? 1) + 1;
				log.push(`commit ${input.repo}: ${said.join(", ")}`);
				return { committed: true, commit: `${head(input.repo)}abcdef0123` };
			}
		),
		ensureTag: vi.fn(async (tag: string, repo?: string) => {
			const content = JSON.stringify(repos[repo!]);
			const key = `${repo}@${tag}`;
			if (tags[key] === undefined) {
				tags[key] = content;
				log.push(`tag ${key}`);
				return true;
			}
			if (tags[key] !== content)
				throw new TagConflictError(`${repo} already has the tag ${tag} at other content`);
			return false;
		}),
		moveTag: vi.fn(async (tag: string, repo?: string) => {
			const content = JSON.stringify(repos[repo!]);
			const key = `${repo}@${tag}`;
			if (moving[key] === content) return false;
			moving[key] = content;
			log.push(`move ${key}`);
			return true;
		}),
	};
	return { source: source as unknown as Source, mock: source, log, repos };
}

function loaderOf(source: Source | undefined, failure = false): PluginLoader {
	return {
		load: async () => {},
		loadFailures: () => (failure ? [{ key: "source", provider: "github", error: new Error("boom") }] : []),
		loadedKeys: () => (source ? ["source"] : []),
		has: (k: string) => k === "source" && Boolean(source),
		get: () => source,
	} as unknown as PluginLoader;
}

function run(source: Source | undefined, over: Record<string, unknown> = {}) {
	const lines: string[] = [];
	const promise = runSyncTemplates({
		loaded: { resolved: {} } as unknown as LoadedConfig,
		context: { repoRoot: root, org: ORG },
		yes: true,
		loader: loaderOf(source),
		print: (l) => lines.push(l),
		...over,
	});
	return { promise, lines };
}

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "sync-templates-"));
	templates = join(root, "templates");
	mkdirSync(templates);
	writeFileSync(join(templates, "package.json"), '{"version":"1.2.0"}');
	writeFileSync(join(templates, "README.md"), "group readme");
	inquirerConfirm.mockReset();
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("runSyncTemplates", () => {
	it("writes the difference to each template repo, removes what the folder dropped and tags the version", async () => {
		put("node/a.md", "A");
		put("node/src/b.ts", "B2");
		put("react/x.md", "X");
		const repos = {
			[`${ORG}/node-template`]: { "a.md": "A", "src/b.ts": "B1", "old.md": "gone" },
			[`${ORG}/react-template`]: {},
		};
		const { source, log } = fakeSource(repos);
		const { promise, lines } = run(source);
		const report = await promise;
		expect(report.status).toBe("ok");
		expect(report.version).toBe("1.2.0");
		expect(log).toEqual([
			`commit ${ORG}/node-template: update src/b.ts, remove old.md`,
			`tag ${ORG}/node-template@templates-v1.2.0`,
			`move ${ORG}/node-template@templates-v1`,
			`commit ${ORG}/react-template: create x.md`,
			`tag ${ORG}/react-template@templates-v1.2.0`,
			`move ${ORG}/react-template@templates-v1`,
		]);
		expect(report.templates.map((t) => [t.name, t.created, t.updated, t.removed, t.tagged, t.majorMoved])).toEqual([
			["node", 0, 1, 1, true, true],
			["react", 1, 0, 0, true, true],
		]);
		expect(report.templates.map((t) => t.commit)).toEqual(["c2abcdef0123", "c2abcdef0123"]);
		expect(lines.join("\n")).toContain(
			"committed c2abcde (0 created, 1 replaced, 1 removed); tagged templates-v1.2.0"
		);
		expect(lines.join("\n")).toContain("templates-v1 moved here");
		expect(lines.join("\n")).toContain("2 ok, 0 fail, 0 skipped");
	});

	it("publishes only the templates named in `only`, and reads no other repo", async () => {
		put("node/a.md", "A");
		put("react/x.md", "X");
		const { source, log, mock } = fakeSource({ [`${ORG}/node-template`]: {}, [`${ORG}/react-template`]: {} });
		const report = await run(source, { only: ["react"] }).promise;
		expect(report.templates.map((t) => t.name)).toEqual(["react"]);
		expect(log.every((l) => l.includes("react-template"))).toBe(true);
		expect(mock.readTree).toHaveBeenCalledTimes(1);
	});

	it("fails before any read when a named template does not exist", async () => {
		put("node/a.md", "A");
		const { source, mock } = fakeSource({ [`${ORG}/node-template`]: {} });
		const { promise, lines } = run(source, { only: ["nope", "node"] });
		expect((await promise).status).toBe("fail");
		expect(lines.join("\n")).toContain("no template named nope (templates: node)");
		expect(mock.readTree).not.toHaveBeenCalled();
	});

	it("never publishes the group's own package.json and README", async () => {
		put("node/a.md", "A");
		const { source, log } = fakeSource({ [`${ORG}/node-template`]: {} });
		await run(source).promise;
		expect(log.some((l) => l.includes("package.json") || l.includes("README"))).toBe(false);
	});

	it("is idempotent: a second run makes no commit and the tag at the same content is a success", async () => {
		put("node/a.md", "A");
		const { source, log, mock } = fakeSource({ [`${ORG}/node-template`]: {} });
		await run(source).promise;
		log.length = 0;
		const { promise, lines } = run(source);
		const report = await promise;
		expect(report.status).toBe("ok");
		expect(log).toEqual([]);
		expect(mock.commitFiles).toHaveBeenCalledTimes(1);
		expect(report.templates[0]?.commit).toBeUndefined();
		expect(lines.join("\n")).toContain("already up to date; templates-v1.2.0 already there");
		expect(report.templates[0]).toMatchObject({
			created: 0,
			updated: 0,
			removed: 0,
			tagged: false,
			majorMoved: false,
		});
		expect(lines.join("\n")).toContain("templates-v1.2.0 already there; templates-v1 already here");
	});

	it("a missing template repo is a failing row, not a creation, and the others still run", async () => {
		put("node/a.md", "A");
		put("react/x.md", "X");
		const { source, log } = fakeSource({ [`${ORG}/react-template`]: {} });
		const { promise, lines } = run(source);
		const report = await promise;
		expect(report.status).toBe("fail");
		expect(report.templates.find((t) => t.name === "node")).toMatchObject({ status: "fail" });
		expect(log).toEqual([
			`commit ${ORG}/react-template: create x.md`,
			`tag ${ORG}/react-template@templates-v1.2.0`,
			`move ${ORG}/react-template@templates-v1`,
		]);
		expect(lines.join("\n")).toContain("1 ok, 1 fail, 0 skipped");
	});

	it("skips a template whose version tag is at older content, leaves its major tag, and goes on", async () => {
		put("node/a.md", "A");
		put("react/x.md", "X");
		const repos = { [`${ORG}/node-template`]: {}, [`${ORG}/react-template`]: {} };
		const { source, mock } = fakeSource(repos, { [`${ORG}/node-template@templates-v1.2.0`]: "other" });
		const { promise, lines } = run(source);
		const report = await promise;
		expect(report.status).toBe("ok");
		expect(report.templates[0]).toMatchObject({
			name: "node",
			status: "skip",
			created: 1,
			reason: expect.stringContaining("other content"),
		});
		expect(report.templates[1]).toMatchObject({ name: "react", status: "ok" });
		expect(mock.ensureTag).toHaveBeenCalledTimes(2);
		// The major tag is moved only for the template that was tagged.
		expect(mock.moveTag).toHaveBeenCalledTimes(1);
		expect(lines.join("\n")).toMatch(/published, but templates-v1\.2\.0 is at older content/);
	});

	it("skips a template that is already up to date when its version tag is at older content", async () => {
		put("node/a.md", "A");
		const { source, mock } = fakeSource(
			{ [`${ORG}/node-template`]: { "a.md": "A" } },
			{ [`${ORG}/node-template@templates-v1.2.0`]: "other" }
		);
		const { promise, lines } = run(source);
		const report = await promise;
		expect(report.templates[0]).toMatchObject({ status: "skip", created: 0 });
		expect(mock.commitFiles).not.toHaveBeenCalled();
		expect(mock.moveTag).not.toHaveBeenCalled();
		expect(lines.join("\n")).toMatch(/already up to date, but templates-v1\.2\.0 is at older content/);
	});

	it("still fails a template whose tag step fails for any other reason", async () => {
		put("node/a.md", "A");
		const { source, mock } = fakeSource({ [`${ORG}/node-template`]: {} });
		mock.ensureTag.mockRejectedValueOnce(new Error("403 Resource not accessible"));
		const report = await run(source).promise;
		expect(report.status).toBe("fail");
		expect(report.templates[0]).toMatchObject({ status: "fail", reason: "403 Resource not accessible" });
		expect(mock.moveTag).not.toHaveBeenCalled();
	});

	it("publishes a binary file, a symlink and an executable file in one commit, bytes and modes exact", async () => {
		const png = Buffer.from([0x89, 0x50, 0, 0xff]);
		mkdirSync(join(templates, "node", "bin"), { recursive: true });
		writeFileSync(join(templates, "node", "logo.png"), png);
		writeFileSync(join(templates, "node", "AGENTS.md"), "rules");
		writeFileSync(join(templates, "node", "bin", "run.sh"), "#!/bin/sh\n", { mode: 0o755 });
		chmodSync(join(templates, "node", "bin", "run.sh"), 0o755);
		symlinkSync("AGENTS.md", join(templates, "node", "CLAUDE.md"));
		const { source, mock, repos } = fakeSource({ [`${ORG}/node-template`]: {} });
		const report = await run(source).promise;
		expect(report.status).toBe("ok");
		expect(mock.commitFiles).toHaveBeenCalledTimes(1);
		const files = repos[`${ORG}/node-template`]!;
		expect(Object.keys(files)).toEqual(["AGENTS.md", "CLAUDE.md", "bin/run.sh", "logo.png"]);
		expect(files["CLAUDE.md"]).toEqual({ mode: "120000", content: Buffer.from("AGENTS.md") });
		expect(files["bin/run.sh"]).toMatchObject({ mode: "100755" });
		expect((files["logo.png"] as { content: Buffer }).content.equals(png)).toBe(true);
		expect(mock.commitFiles).toHaveBeenCalledWith(
			expect.objectContaining({
				repo: `${ORG}/node-template`,
				message: "chore: sync from theholocron/holocron templates-v1.2.0",
				base: "c1",
			})
		);
	});

	it("an exec-bit change alone is a commit, then a rerun is quiet; a deleted and a renamed file go in the same commit", async () => {
		put("node/old-name.md", "same");
		writeFileSync(join(templates, "node", "run.sh"), "x", { mode: 0o755 });
		chmodSync(join(templates, "node", "run.sh"), 0o755);
		const { source, log } = fakeSource({
			[`${ORG}/node-template`]: { "run.sh": "x", "new-name.md": "same", "dropped.md": "d" },
		});
		await run(source).promise;
		expect(log[0]).toBe(
			`commit ${ORG}/node-template: create old-name.md, update run.sh, remove dropped.md, remove new-name.md`
		);
		log.length = 0;
		await run(source).promise;
		expect(log).toEqual([]);
	});

	it("fails a template whose branch moved since it was read, tags nothing there and goes on", async () => {
		put("node/a.md", "A");
		put("react/x.md", "X");
		const { source, mock } = fakeSource({ [`${ORG}/node-template`]: {}, [`${ORG}/react-template`]: {} });
		mock.commitFiles.mockRejectedValueOnce(new Error("main moved since it was read; nothing was changed"));
		const report = await run(source).promise;
		expect(report.status).toBe("fail");
		expect(report.templates[0]).toMatchObject({
			name: "node",
			status: "fail",
			reason: "main moved since it was read; nothing was changed",
			created: 0,
		});
		expect(report.templates[1]).toMatchObject({ name: "react", status: "ok" });
		expect(mock.ensureTag).toHaveBeenCalledTimes(1);
	});

	it("writes nothing with --dry-run and says what it would do", async () => {
		put("node/a.md", "A");
		const { source, log, mock } = fakeSource({ [`${ORG}/node-template`]: { "old.md": "x" } });
		const { promise, lines } = run(source, { context: { repoRoot: root, org: ORG, dryRun: true }, yes: false });
		const report = await promise;
		expect(report.status).toBe("ok");
		expect(log).toEqual([]);
		expect(report.templates[0]).toMatchObject({ status: "skip", created: 1, removed: 1 });
		expect(lines.join("\n")).toContain(
			"1 to create, 0 to replace, 1 to remove; would tag templates-v1.2.0 and move templates-v1"
		);
		expect(mock.commitFiles).not.toHaveBeenCalled();
	});

	it("a dry run names the modes it would change", async () => {
		mkdirSync(join(templates, "node"));
		writeFileSync(join(templates, "node", "run.sh"), "x", { mode: 0o755 });
		chmodSync(join(templates, "node", "run.sh"), 0o755);
		symlinkSync("AGENTS.md", join(templates, "node", "CLAUDE.md"));
		const { source } = fakeSource({ [`${ORG}/node-template`]: { "run.sh": "x" } });
		const { promise, lines } = run(source, { context: { repoRoot: root, org: ORG, dryRun: true } });
		await promise;
		expect(lines.join("\n")).toContain(
			"1 to create, 1 to replace, 0 to remove (modes: CLAUDE.md new -> 120000, run.sh 100644 -> 100755); would tag"
		);
	});

	it("a dry run still reports a missing repo as failing", async () => {
		put("node/a.md", "A");
		const { source } = fakeSource({});
		const report = await run(source, { context: { repoRoot: root, org: ORG, dryRun: true } }).promise;
		expect(report.status).toBe("fail");
	});

	it("asks first with the default prompt and writes after a yes", async () => {
		put("node/a.md", "A");
		inquirerConfirm.mockResolvedValue(true);
		const { source, log } = fakeSource({ [`${ORG}/node-template`]: {} });
		const report = await run(source, { yes: false, interactive: true }).promise;
		expect(report.status).toBe("ok");
		expect(inquirerConfirm).toHaveBeenCalledWith(
			expect.objectContaining({
				message: "Publish 1 template(s) as templates-v1.2.0 (and templates-v1)?",
				default: false,
			})
		);
		expect(log).toHaveLength(3);
	});

	it("uses an injected confirm, and a no writes nothing", async () => {
		put("node/a.md", "A");
		const { source, log } = fakeSource({ [`${ORG}/node-template`]: {} });
		const confirm = vi.fn(async () => false);
		const { promise, lines } = run(source, { yes: false, interactive: true, confirm });
		const report = await promise;
		expect(report.status).toBe("cancelled");
		expect(log).toEqual([]);
		expect(lines.join("\n")).toContain("cancelled; nothing was changed");
	});

	it("refuses without a terminal, --yes or --dry-run", async () => {
		put("node/a.md", "A");
		const { source, log } = fakeSource({ [`${ORG}/node-template`]: {} });
		await expect(run(source, { yes: false, interactive: false }).promise).rejects.toThrow(/pass --yes/);
		expect(log).toEqual([]);
	});

	it("looks at stdin when interactive is not given", async () => {
		put("node/a.md", "A");
		const { source } = fakeSource({ [`${ORG}/node-template`]: {} });
		const was = process.stdin.isTTY;
		process.stdin.isTTY = false;
		try {
			await expect(run(source, { yes: false }).promise).rejects.toThrow(/pass --yes/);
		} finally {
			process.stdin.isTTY = was;
		}
	});

	it("asks nothing when no template could be read", async () => {
		put("node/a.md", "A");
		const { source } = fakeSource({});
		const report = await run(source, { yes: false, interactive: false }).promise;
		expect(report.status).toBe("fail");
	});

	it("skips when there are no template folders", async () => {
		const { source } = fakeSource({});
		const report = await run(source).promise;
		expect(report).toMatchObject({ status: "skip", templates: [] });
	});

	it("fails when the group has no version", async () => {
		put("node/a.md", "A");
		writeFileSync(join(templates, "package.json"), "{}");
		const { source } = fakeSource({});
		const report = await run(source).promise;
		expect(report.status).toBe("fail");
		expect(report.reason).toMatch(/has no version/);
	});

	it("fails when no organization is known", async () => {
		put("node/a.md", "A");
		const { source } = fakeSource({});
		const report = await run(source, { context: { repoRoot: root } }).promise;
		expect(report.status).toBe("fail");
		expect(report.reason).toMatch(/no organization/);
	});

	it("fails when there is no source provider, and says why it did not load", async () => {
		put("node/a.md", "A");
		const none = await run(undefined).promise;
		expect(none.reason).toMatch(
			/no `source` provider that can read a file tree \(`readTree`\), commit files \(`commitFiles`\)/
		);
		const failed = await run(undefined, { loader: loaderOf(undefined, true) }).promise;
		expect(failed.reason).toMatch(/failed to load/);
	});

	it("fails when the source provider cannot read a tree or commit files", async () => {
		put("node/a.md", "A");
		const { source } = fakeSource({});
		for (const missing of ["readTree", "commitFiles"]) {
			const partial = { ...source, [missing]: undefined } as unknown as Source;
			const report = await run(partial).promise;
			expect(report.status).toBe("fail");
			expect(report.reason).toMatch(/commitFiles/);
		}
	});

	it("fails when the source provider cannot tag", async () => {
		put("node/a.md", "A");
		const { source } = fakeSource({});
		const partial = { ...source, ensureTag: undefined } as unknown as Source;
		const report = await run(partial).promise;
		expect(report.status).toBe("fail");
	});

	it("fails when the source provider cannot move a tag", async () => {
		put("node/a.md", "A");
		const { source } = fakeSource({});
		const partial = { ...source, moveTag: undefined } as unknown as Source;
		const report = await run(partial).promise;
		expect(report.status).toBe("fail");
	});

	it("fails a template whose major tag cannot be moved, and goes on", async () => {
		put("node/a.md", "A");
		put("react/x.md", "X");
		const { source, mock } = fakeSource({ [`${ORG}/node-template`]: {}, [`${ORG}/react-template`]: {} });
		mock.moveTag.mockRejectedValueOnce(new Error("no ref access"));
		const report = await run(source).promise;
		expect(report.status).toBe("fail");
		expect(report.templates[0]).toMatchObject({ name: "node", status: "fail", reason: "no ref access" });
		expect(report.templates[1]).toMatchObject({ name: "react", status: "ok", majorMoved: true });
	});

	it("moves the major tag to the new content when the version only changes the minor", async () => {
		put("node/a.md", "A");
		const { source, log } = fakeSource({ [`${ORG}/node-template`]: {} });
		await run(source).promise;
		writeFileSync(
			join(templates, "package.json"),
			JSON.stringify({ name: "@theholocron/templates", version: "1.3.0" })
		);
		put("node/a.md", "A2");
		log.length = 0;
		const report = await run(source).promise;
		expect(report.status).toBe("ok");
		expect(log).toEqual([
			`commit ${ORG}/node-template: update a.md`,
			`tag ${ORG}/node-template@templates-v1.3.0`,
			`move ${ORG}/node-template@templates-v1`,
		]);
	});

	it("prints to the console when no printer is given", async () => {
		put("node/a.md", "A");
		const { source } = fakeSource({ [`${ORG}/node-template`]: {} });
		const log = vi.spyOn(console, "log").mockImplementation(() => {});
		try {
			await run(source, { print: undefined }).promise;
			expect(log).toHaveBeenCalled();
		} finally {
			log.mockRestore();
		}
	});

	it("takes an explicit templates folder", async () => {
		const other = mkdtempSync(join(tmpdir(), "sync-templates-other-"));
		try {
			mkdirSync(join(other, "vue"));
			writeFileSync(join(other, "vue", "v.md"), "V");
			writeFileSync(join(other, "package.json"), '{"version":"3.0.0"}');
			const { source, log } = fakeSource({ [`${ORG}/vue-template`]: {} });
			const report = await run(source, { templatesDir: other }).promise;
			expect(report.version).toBe("3.0.0");
			expect(log).toContain(`tag ${ORG}/vue-template@templates-v3.0.0`);
		} finally {
			rmSync(other, { recursive: true, force: true });
		}
	});
});

describe("runSyncTemplates through a pull request (#2941)", () => {
	function withPullRequests(merged: boolean) {
		put("node/a.md", "A2");
		const fake = fakeSource({ [`${ORG}/node-template`]: { "a.md": "A1" } });
		const calls: string[] = [];
		const source = fake.mock as Record<string, unknown>;
		source.readTree = vi.fn(async () => ({
			commit: "c1",
			branch: "trunk",
			entries: [{ path: "a.md", mode: "100644", sha: sha("A1") }],
		}));
		source.createPullRequest = vi.fn(
			async (input: { head: string; base: string; draft?: boolean; title: string }) => {
				calls.push(`open ${input.head} -> ${input.base} draft=${String(input.draft)}`);
				return { pullRequest: { number: 7 }, created: true, draft: false, dropped: [] };
			}
		);
		source.mergePullRequest = vi.fn(async (number: number) => {
			calls.push(`merge #${number}`);
			return merged
				? { merged: true, commit: "feedbeefcafe" }
				: { merged: false, reason: "required checks pending" };
		});
		source.deleteBranch = vi.fn(async (name: string) => void calls.push(`delete ${name}`));
		return { ...fake, calls };
	}

	it("commits on a branch, opens and merges the pull request, then tags", async () => {
		const { source, mock, calls, log } = withPullRequests(true);
		const { promise, lines } = run(source);
		const report = await promise;
		expect(mock.commitFiles).toHaveBeenCalledWith(expect.objectContaining({ branch: "sync/templates-v1.2.0" }));
		expect(calls).toEqual([
			"open sync/templates-v1.2.0 -> trunk draft=false",
			"merge #7",
			"delete sync/templates-v1.2.0",
		]);
		expect(log.at(-2)).toBe(`tag ${ORG}/node-template@templates-v1.2.0`);
		expect(report.templates[0]).toMatchObject({
			status: "ok",
			pullRequest: 7,
			commit: "feedbeefcafe",
			tagged: true,
		});
		expect(lines.join("\n")).toContain("merged #7 feedbee");
	});

	it("leaves a pull request the checks hold open, and does not tag", async () => {
		const { source, mock, calls } = withPullRequests(false);
		const { promise, lines } = run(source);
		const report = await promise;
		expect(calls).toEqual(["open sync/templates-v1.2.0 -> trunk draft=false", "merge #7"]);
		expect(mock.ensureTag).not.toHaveBeenCalled();
		expect(report.templates[0]).toMatchObject({
			status: "skip",
			pullRequest: 7,
			reason: "required checks pending",
		});
		expect(lines.join("\n")).toContain("opened #7, not merged yet (required checks pending)");
	});

	it("commits straight to the default branch when the source cannot open pull requests", async () => {
		put("node/a.md", "A2");
		const { source, mock } = fakeSource({ [`${ORG}/node-template`]: { "a.md": "A1" } });
		await run(source).promise;
		expect(mock.commitFiles).toHaveBeenCalledWith(expect.not.objectContaining({ branch: expect.anything() }));
	});
});
