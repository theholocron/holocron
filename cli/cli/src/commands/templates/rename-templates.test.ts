// The tests run on the Node the repo pins (26); the 22.0 floor is for consumers of the packages.
// eslint-disable-next-line n/no-unsupported-features/node-builtins
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("node:child_process", () => ({
	execFileSync: vi.fn(),
	spawnSync: vi.fn(() => ({ status: 0, error: undefined })),
}));

import type { Source } from "../../plugin/index.js";
import { runNew } from "../new/index.js";

const templatesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../templates");
const types = readdirSync(templatesDir).filter((d) => statSync(path.join(templatesDir, d)).isDirectory());
const SKIP = new Set(["node_modules", ".git", "dist", ".turbo"]);

function files(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
		SKIP.has(e.name) ? [] : e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]
	);
}

function manifestNames(dir: string): string[] {
	return files(dir)
		.filter((f) => path.basename(f) === "package.json")
		.map((f) => (JSON.parse(readFileSync(f, "utf8")) as { name?: string }).name ?? "");
}

const roots: string[] = [];
afterEach(() => {
	for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true });
});

/** Runs `new repo` over a copy of the real template folder; the fake `createRepoFromTemplate` makes the copy. */
async function rename(type: string, options: Partial<Parameters<typeof runNew>[0]>): Promise<string> {
	const cwd = mkdtempSync(path.join(tmpdir(), "holocron-rename-"));
	roots.push(cwd);
	const source = {
		key: "source",
		providerName: "github",
		createRepoFromTemplate: async (input: { owner: string; name: string }) => {
			cpSync(path.join(templatesDir, type), path.join(cwd, "my-repo"), {
				recursive: true,
				verbatimSymlinks: true,
			});
			return {
				fullName: `${input.owner}/${input.name}`,
				cloneUrl: "https://github.com/acme/my-repo.git",
				created: true,
			};
		},
	} as unknown as Source;
	await runNew({
		type,
		name: "my-repo",
		cwd,
		org: "acme",
		// `new repo` asks for the admin token before it creates anything (#3052); this one is never used.
		token: "test-admin-token",
		...options,
		noVerify: true,
		source,
		findCheckout: () => undefined,
		print: () => {},
		exec: () => {},
	});
	return path.join(cwd, "my-repo");
}

describe.each(types)("new repo over the %s template", (type) => {
	const own = manifestNames(path.join(templatesDir, type)).filter((n) => n.startsWith("@theholocron/"));

	it("leaves none of the template's package names and moves them to the org's scope", async () => {
		const repo = await rename(type, {});
		for (const file of files(repo)) {
			const text = readFileSync(file, "utf8");
			for (const name of own) expect(text, `${file} still has ${name}`).not.toContain(name);
			expect(text, `${file} still has ${type}-template`).not.toContain(`${type}-template`);
		}
		expect(manifestNames(repo).every((n) => n.startsWith("@acme/"))).toBe(true);
	});

	it("takes --scope instead of the org", async () => {
		const repo = await rename(type, { scope: "@widgets" });
		expect(manifestNames(repo).every((n) => n.startsWith("@widgets/"))).toBe(true);
	});
});

/** The `tasks: [ ... ],` block of a config: what a rewrite from the wizard's answers used to lose. */
const tasksOf = (config: string): string => /^\ttasks: \[[\s\S]*?^\t\],$/m.exec(config)?.[0] ?? "";

describe.each(types)("new repo keeps the config of the %s template", (type) => {
	const own = path.join(templatesDir, type, "holocron.config.ts");

	it.runIf(existsSync(own))("keeps its tasks and sets the new name, description and topics", async () => {
		const repo = await rename(type, {
			description: 'A "quoted" description',
			homepage: "https://my-repo.example.com",
			topics: ["one", "two"],
			openSource: false,
			usesExternalPackages: true,
			vaultProvider: "1password",
			deploymentProvider: "vercel",
			protection: "relaxed",
			skills: ["git-safety"],
		});
		const config = readFileSync(path.join(repo, "holocron.config.ts"), "utf8");
		const before = readFileSync(own, "utf8");
		expect(tasksOf(before)).not.toBe("");
		expect(tasksOf(config)).toBe(tasksOf(before));
		expect(config).toContain(`name: "acme/my-repo",`);
		expect(config).toContain(String.raw`description: "A \"quoted\" description",`);
		expect(config).toContain(`topics: ["one", "two"],`);
		expect(config).toContain("open_source: false,");
		expect(config).toContain("uses_external_packages: true,");
		expect(config).toContain(`vault: ["1password", { vault: "my-repo" }],`);
		expect(config).toContain(`deployment: "vercel",`);
		expect(config).toContain(`protection: "relaxed",`);
		expect(config).toContain(`skills: ["git-safety"],`);
	});

	it.runIf(!existsSync(own))("keeps its JSON config and writes no TypeScript one", async () => {
		const repo = await rename(type, { description: "d" });
		expect(existsSync(path.join(repo, "holocron.config.ts"))).toBe(false);
		expect(existsSync(path.join(repo, "holocron.config.json"))).toBe(true);
	});
});
