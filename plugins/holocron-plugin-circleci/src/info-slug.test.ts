import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { ci, createContext } from "./index.js";
import { parseInfoSlug, readInfoSlug } from "./info-slug.js";

const SLUG = "circleci/org-id/project-id";
const INFO = `organization:\n    id: org\n    name: The Org\nproject:\n    id: p\n    slug: ${SLUG}\n    name: demo\n`;

const roots: string[] = [];
/** A folder with `.circleci/info.yml` holding `text`, or with no file when it is left out. */
function repo(text?: string): string {
	const root = mkdtempSync(join(tmpdir(), "circleci-info-"));
	roots.push(root);
	if (text !== undefined) {
		mkdirSync(join(root, ".circleci"));
		writeFileSync(join(root, ".circleci", "info.yml"), text);
	}
	return root;
}
afterEach(() => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("parseInfoSlug", () => {
	it("reads the slug under project, whatever follows or precedes it", () => {
		expect(parseInfoSlug(INFO)).toBe(SLUG);
		expect(parseInfoSlug(INFO.replaceAll("\n", "\r\n"))).toBe(SLUG);
		expect(parseInfoSlug(`project: # the project\n  slug: "${SLUG}" # quoted\n`)).toBe(SLUG);
		expect(parseInfoSlug(`project:\n\n  slug: '${SLUG}'\n`)).toBe(SLUG);
	});

	it("ignores a slug that is not the project's", () => {
		expect(parseInfoSlug("organization:\n  slug: org/only\nproject:\n  name: demo\n")).toBeUndefined();
		expect(parseInfoSlug("slug: top/level\n")).toBeUndefined();
		expect(parseInfoSlug("project:\n  slug:\n")).toBeUndefined();
		expect(parseInfoSlug("")).toBeUndefined();
	});
});

describe("readInfoSlug", () => {
	it("reads the file under the repository root", () => {
		expect(readInfoSlug(repo(INFO))).toBe(SLUG);
	});

	it("has no answer with no root or no file", () => {
		expect(readInfoSlug(undefined)).toBeUndefined();
		expect(readInfoSlug(repo())).toBeUndefined();
	});
});

describe("where the capability's slug comes from", () => {
	const env = { HOLOCRON_CIRCLECI_PROJECT: "circleci/from/variable" };
	const slugOf = (options: Parameters<typeof createContext>[0]) =>
		(ci(createContext(options)) as unknown as { target: { vcs: string; owner: string; repo: string } }).target;

	it("is info.yml before the variable", () => {
		expect(slugOf({ repoRoot: repo(INFO), env })).toEqual({ vcs: "circleci", owner: "org-id", repo: "project-id" });
	});

	it("is the variable when the file is missing or names no slug", () => {
		expect(slugOf({ repoRoot: repo(), env }).repo).toBe("variable");
		expect(slugOf({ repoRoot: repo("project:\n  name: demo\n"), env }).repo).toBe("variable");
	});

	it("is the projectSlug option before both", () => {
		expect(slugOf({ repoRoot: repo(INFO), env, projectSlug: "gh/own/er" })).toEqual({
			vcs: "gh",
			owner: "own",
			repo: "er",
		});
	});
});
