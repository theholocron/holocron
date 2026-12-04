import {
	copyFileSync,
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	readlinkSync,
	rmSync,
	symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("node:child_process", () => ({
	execFileSync: vi.fn(),
	spawnSync: vi.fn(() => ({ status: 0, error: undefined })),
}));

import { fakeLogger } from "@theholocron/observability/testing";

import { loadConfig } from "../../config/config-system.js";
import { runNew } from "../new/new.js";
import { ORG_BLOCK_BEGIN } from "../repo-files/generate-agent-files.js";
import { generateRepoFiles } from "../repo-files/generate-repo-files.js";

/** `templates/node` of this checkout: read in place, never changed, never installed. */
const TEMPLATE = resolve(fileURLToPath(new URL("../../../../../templates/node", import.meta.url)));

/** Files `generateRepoFiles()` rewrites in the template that is already there (a merge), not ones it adds. */
const MERGED = new Set(["AGENTS.md", "package.json", "pnpm-workspace.yaml", ".gitignore", ".claude/settings.json"]);

/** This package (`@theholocron/cli`), built: what a template's `holocron.config.ts` imports. */
const CLI = resolve(fileURLToPath(new URL("../../..", import.meta.url)));

/** `@theholocron/tsconfig`, which the template's `tsconfig.json` extends and the config loader reads. */
const TSCONFIG = resolve(fileURLToPath(new URL("../../../../../configs/tsconfig", import.meta.url)));

/** Copies a folder the way a clone has it: files as files and a symlink as a symlink (`fs.cpSync` is too new for `engines.node`). */
function copyTree(from: string, to: string): void {
	mkdirSync(to, { recursive: true });
	for (const entry of readdirSync(from, { withFileTypes: true })) {
		const source = join(from, entry.name);
		const target = join(to, entry.name);
		if (entry.isSymbolicLink()) symlinkSync(readlinkSync(source), target);
		else if (entry.isDirectory()) copyTree(source, target);
		else copyFileSync(source, target);
	}
}

let work: string;
/** A copy of the template outside this checkout, so the loader finds no `.holocron/` of this repo above it. */
let copy: string;

beforeEach(() => {
	work = mkdtempSync(join(tmpdir(), "template-node-"));
	copy = join(work, "copy");
	copyTree(TEMPLATE, copy);
	mkdirSync(join(copy, "node_modules", "@theholocron"), { recursive: true });
	symlinkSync(CLI, join(copy, "node_modules", "@theholocron", "cli"));
	symlinkSync(TSCONFIG, join(copy, "node_modules", "@theholocron", "tsconfig"));
});
afterEach(() => {
	rmSync(work, { recursive: true, force: true });
});

describe("templates/node", () => {
	it("keeps no file that setup or sync writes, and no lockfile, changelog or git directory", async () => {
		const loaded = await loadConfig(copy);
		const entries = await generateRepoFiles({ loaded, repoRoot: copy });
		const written = entries.flatMap((entry) => (entry.kind === "file" ? [entry.path] : []));
		expect(written).toContain(".github/dependabot.yml");
		expect(written).toContain("turbo.json");

		const kept = written.filter((path) => !MERGED.has(path) && existsSync(join(copy, path)));
		expect(kept).toEqual([]);
		for (const path of ["pnpm-lock.yaml", "CHANGELOG.md", ".git", ".github", ".husky", "codecov.yml", "fern"]) {
			expect(existsSync(join(copy, path))).toBe(false);
		}
		expect(readFileSync(join(TEMPLATE, "AGENTS.md"), "utf8")).not.toContain(ORG_BLOCK_BEGIN);
		expect(readlinkSync(join(TEMPLATE, "CLAUDE.md"))).toBe("AGENTS.md");
	});

	it("loads its config from the presets and lists the secret scan", async () => {
		const loaded = await loadConfig(copy);
		const names = (loaded.resolved.tasks ?? []).map((task) => (typeof task === "string" ? task : task.name));
		expect(names).toContain("scan:secrets");
		const source = readFileSync(join(TEMPLATE, "holocron.config.ts"), "utf8");
		expect(source).toContain("@theholocron/cli/presets");
		expect(source).not.toContain("holocron-config");
		expect(readFileSync(join(TEMPLATE, "package.json"), "utf8")).not.toContain("holocron-config");
	});

	it("pins no version of the CLI or a plugin of its own", () => {
		const pkg = JSON.parse(readFileSync(join(TEMPLATE, "package.json"), "utf8")) as {
			devDependencies: Record<string, string>;
		};
		const own = Object.entries(pkg.devDependencies).filter(([name]) => name.startsWith("@theholocron/"));
		expect(own.length).toBeGreaterThan(0);
		expect(own.filter(([, range]) => !range.startsWith("catalog:"))).toEqual([]);
	});

	it("is renamed by `new repo`: the slug, the description and the homepage reach package.json and the README", async () => {
		const printed: string[] = [];
		const calls: string[][] = [];
		const report = await runNew({
			type: "node",
			name: "my-library",
			description: "My library description",
			homepage: "https://my-library.example.com",
			cwd: work,
			noVerify: true,
			logger: fakeLogger(),
			print: (line) => printed.push(line),
			exec: (cmd, args) => {
				calls.push([cmd, ...args]);
				// `gh repo create --template` clones the template; the copy stands in for it.
				if (cmd === "gh" && args[0] === "repo" && args[1] === "create") {
					copyTree(TEMPLATE, join(work, "my-library"));
				}
			},
		});

		expect(report.status).toBe("ok");
		const dir = join(work, "my-library");
		const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as Record<string, string>;
		expect(pkg["name"]).toBe("@theholocron/my-library");
		expect(pkg["description"]).toBe("My library description");
		expect(pkg["homepage"]).toBe("https://my-library.example.com");
		const readme = readFileSync(join(dir, "README.md"), "utf8");
		expect(readme).toContain("`@theholocron/my-library`");
		expect(readme).toContain("My library description");
		expect(readme).not.toContain("node-template");
		expect(readme).not.toContain("Getting Started");
		expect(readFileSync(join(dir, "AGENTS.md"), "utf8")).toContain("My library description");
		expect(readFileSync(join(dir, "holocron.config.ts"), "utf8")).toContain("My library description");
		expect(lstatSync(join(dir, "CLAUDE.md")).isSymbolicLink()).toBe(true);
		expect(calls).toContainEqual(["git", "commit", "-s", "-m", "chore: bootstrap from node-template"]);
	});
});
