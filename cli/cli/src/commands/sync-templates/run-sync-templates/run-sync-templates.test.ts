import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const inquirerConfirm = vi.hoisted(() => vi.fn());
vi.mock("@inquirer/prompts", () => ({ confirm: inquirerConfirm }));

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, Source } from "../../../plugin/index.js";
import { runSyncTemplates } from "./run-sync-templates.js";

const ORG = "acme";
let root: string;
let templates: string;

function put(rel: string, content: string) {
	const full = join(templates, rel);
	mkdirSync(dirname(full), { recursive: true });
	writeFileSync(full, content);
}

/** An in-memory `source`: each repo is a map of path to text, and each tag the contents it was made at. */
function fakeSource(repos: Record<string, Record<string, string>>, tags: Record<string, string | undefined> = {}) {
	const log: string[] = [];
	const moving: Record<string, string> = {};
	const source = {
		key: "source",
		providerName: "fake",
		listFiles: vi.fn(async (repo?: string) => {
			if (!repos[repo!]) throw new Error(`${repo} was not found`);
			return Object.keys(repos[repo!]!).sort();
		}),
		readFile: vi.fn(async (path: string, repo?: string) => {
			const content = repos[repo!]?.[path];
			return content === undefined ? null : { content, version: `v:${content}` };
		}),
		writeFile: vi.fn(async (path: string, content: string, opts: { repo?: string; version?: string }) => {
			log.push(`${opts.version ? "update" : "create"} ${opts.repo}/${path}`);
			repos[opts.repo!]![path] = content;
		}),
		deleteFile: vi.fn(async (path: string, opts: { repo?: string }) => {
			log.push(`remove ${opts.repo}/${path}`);
			delete repos[opts.repo!]![path];
		}),
		ensureTag: vi.fn(async (tag: string, repo?: string) => {
			const content = JSON.stringify(repos[repo!]);
			const key = `${repo}@${tag}`;
			if (tags[key] === undefined) {
				tags[key] = content;
				log.push(`tag ${key}`);
				return true;
			}
			if (tags[key] !== content) throw new Error(`${repo} already has the tag ${tag} at other content`);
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
	return { source: source as unknown as Source, mock: source, log };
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
			`update ${ORG}/node-template/src/b.ts`,
			`remove ${ORG}/node-template/old.md`,
			`tag ${ORG}/node-template@templates-v1.2.0`,
			`move ${ORG}/node-template@templates-v1`,
			`create ${ORG}/react-template/x.md`,
			`tag ${ORG}/react-template@templates-v1.2.0`,
			`move ${ORG}/react-template@templates-v1`,
		]);
		expect(report.templates.map((t) => [t.name, t.created, t.updated, t.removed, t.tagged, t.majorMoved])).toEqual([
			["node", 0, 1, 1, true, true],
			["react", 1, 0, 0, true, true],
		]);
		expect(lines.join("\n")).toContain("templates-v1 moved here");
		expect(lines.join("\n")).toContain("2 ok, 0 fail, 0 skipped");
	});

	it("never publishes the group's own package.json and README", async () => {
		put("node/a.md", "A");
		const { source, log } = fakeSource({ [`${ORG}/node-template`]: {} });
		await run(source).promise;
		expect(log.some((l) => l.includes("package.json") || l.includes("README"))).toBe(false);
	});

	it("is idempotent: a second run writes nothing and the tag at the same content is a success", async () => {
		put("node/a.md", "A");
		const { source, log } = fakeSource({ [`${ORG}/node-template`]: {} });
		await run(source).promise;
		log.length = 0;
		const { promise, lines } = run(source);
		const report = await promise;
		expect(report.status).toBe("ok");
		expect(log).toEqual([]);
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
			`create ${ORG}/react-template/x.md`,
			`tag ${ORG}/react-template@templates-v1.2.0`,
			`move ${ORG}/react-template@templates-v1`,
		]);
		expect(lines.join("\n")).toContain("1 ok, 1 fail, 0 skipped");
	});

	it("fails one template whose tag is at other content and goes on", async () => {
		put("node/a.md", "A");
		put("react/x.md", "X");
		const repos = { [`${ORG}/node-template`]: {}, [`${ORG}/react-template`]: {} };
		const { source, mock } = fakeSource(repos, { [`${ORG}/node-template@templates-v1.2.0`]: "other" });
		const report = await run(source).promise;
		expect(report.status).toBe("fail");
		expect(report.templates[0]).toMatchObject({
			name: "node",
			status: "fail",
			reason: expect.stringContaining("other content"),
		});
		expect(report.templates[1]).toMatchObject({ name: "react", status: "ok" });
		expect(mock.ensureTag).toHaveBeenCalledTimes(2);
	});

	it("fails a template with a binary file before writing anything", async () => {
		mkdirSync(join(templates, "node"));
		writeFileSync(join(templates, "node", "logo.png"), Buffer.from([0, 1, 2]));
		const { source, log } = fakeSource({ [`${ORG}/node-template`]: {} });
		const report = await run(source).promise;
		expect(report.status).toBe("fail");
		expect(log).toEqual([]);
	});

	it("writes nothing with --dry-run and says what it would do", async () => {
		put("node/a.md", "A");
		const { source, log } = fakeSource({ [`${ORG}/node-template`]: { "old.md": "x" } });
		const { promise, lines } = run(source, { context: { repoRoot: root, org: ORG, dryRun: true }, yes: false });
		const report = await promise;
		expect(report.status).toBe("ok");
		expect(log).toEqual([]);
		expect(report.templates[0]).toMatchObject({ status: "skip", created: 1, removed: 1 });
		expect(lines.join("\n")).toContain(
			"1 to create, 0 to replace, 1 to remove; would tag templates-v1.2.0 and move templates-v1"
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
		expect(none.reason).toMatch(/no `source` provider/);
		const failed = await run(undefined, { loader: loaderOf(undefined, true) }).promise;
		expect(failed.reason).toMatch(/failed to load/);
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
			`update ${ORG}/node-template/a.md`,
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
