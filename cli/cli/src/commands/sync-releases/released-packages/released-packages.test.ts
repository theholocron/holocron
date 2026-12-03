import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { makeTempWorkspace } from "../../publish/publish.fixtures.js";
import { distTagOf, releasedPackages } from "./released-packages.js";

const git = (cwd: string, ...args: string[]) =>
	// Signing off: a machine with `commit.gpgsign` set globally would otherwise fail the temporary repo's commits.
	execFileSync(
		"git",
		[
			"-c",
			"user.name=t",
			"-c",
			"user.email=t@example.com",
			"-c",
			"commit.gpgsign=false",
			"-c",
			"tag.gpgsign=false",
			...args,
		],
		{
			cwd,
			encoding: "utf8",
		}
	).trim();

const pkg = (name: string, version: string, extra: Record<string, unknown> = {}) => ({ name, version, ...extra });

/** A repo with two commits: the first with `before`, the second with `after` (package folder to manifest). */
function repo(before: Record<string, object>, after: Record<string, object>) {
	const files = (set: Record<string, object>) =>
		Object.fromEntries(Object.entries(set).map(([dir, m]) => [`${dir}/package.json`, m]));
	const root = makeTempWorkspace({
		"pnpm-workspace.yaml": "packages:\n  - 'packages/*'\n  - 'apps/*'\n",
		...files(after),
	});
	git(root, "init", "-q");
	const write = async (set: Record<string, object>) => {
		const { writeFileSync } = await import("node:fs");
		for (const [dir, manifest] of Object.entries(files(set))) {
			writeFileSync(`${root}/${dir}`, JSON.stringify(manifest));
		}
	};
	return { root, write, before, after };
}

describe("releasedPackages", () => {
	it("lists the public packages whose version changed, with the dist-tag, and skips private ones and apps", async () => {
		const { root, write, before } = repo(
			{
				"packages/a": pkg("@x/a", "1.0.0"),
				"packages/b": pkg("@x/b", "1.0.0"),
				"packages/p": pkg("@x/p", "1.0.0", { private: true }),
				"apps/app": pkg("@x/app", "1.0.0"),
			},
			{
				"packages/a": pkg("@x/a", "1.1.0"),
				"packages/b": pkg("@x/b", "1.0.0"),
				"packages/p": pkg("@x/p", "2.0.0", { private: true }),
				"apps/app": pkg("@x/app", "2.0.0"),
			}
		);
		await write(before);
		git(root, "add", "-A");
		git(root, "commit", "-q", "-m", "one");
		const from = git(root, "rev-parse", "HEAD");
		await write({
			"packages/a": pkg("@x/a", "1.1.0"),
			"packages/b": pkg("@x/b", "2.0.0-alpha.3"),
			"packages/p": pkg("@x/p", "2.0.0", { private: true }),
			"apps/app": pkg("@x/app", "2.0.0"),
		});
		git(root, "add", "-A");
		git(root, "commit", "-q", "-m", "two");
		const to = git(root, "rev-parse", "HEAD");
		expect(releasedPackages(root, from, to)).toEqual([
			{ name: "@x/a", version: "1.1.0", distTag: "latest" },
			{ name: "@x/b", version: "2.0.0-alpha.3", distTag: "alpha" },
		]);
		expect(releasedPackages(root, to, to)).toEqual([]);
		// No `from`: everything public counts, and a package missing at `from` counts too.
		expect(releasedPackages(root, undefined, to).map((p) => p.name)).toEqual(["@x/a", "@x/b"]);
		// The first release has no earlier tag, so the workflow passes `--from=` empty: the same as no `from`.
		expect(releasedPackages(root, "", to).map((p) => p.name)).toEqual(["@x/a", "@x/b"]);
	});

	it("counts a package that did not exist at from, and skips one that is broken or not committed at to", async () => {
		const { root } = repo(
			{},
			{
				"packages/old": pkg("@x/old", "1.0.0"),
				"packages/new": pkg("@x/new", "1.0.0"),
				"packages/broken": pkg("@x/broken", "1.0.0"),
				"packages/ghost": pkg("@x/ghost", "1.0.0"),
			}
		);
		git(root, "add", "pnpm-workspace.yaml", "packages/old/package.json");
		git(root, "commit", "-q", "-m", "one");
		const from = git(root, "rev-parse", "HEAD");
		// committed with a manifest that is not JSON, then the working tree is made valid again for discovery
		writeFileSync(`${root}/packages/broken/package.json`, "{ not json");
		git(root, "add", "packages/new/package.json", "packages/broken/package.json");
		git(root, "commit", "-q", "-m", "two");
		const to = git(root, "rev-parse", "HEAD");
		writeFileSync(`${root}/packages/broken/package.json`, JSON.stringify(pkg("@x/broken", "1.0.0")));
		// ghost is in the working tree and in no commit
		expect(releasedPackages(root, from, to).map((p) => p.name)).toEqual(["@x/new"]);
	});

	it("reads the root manifest of a single-package repository", async () => {
		const root = makeTempWorkspace({ "package.json": pkg("@x/root", "1.0.0") });
		git(root, "init", "-q");
		git(root, "add", "-A");
		git(root, "commit", "-q", "-m", "one");
		const from = git(root, "rev-parse", "HEAD");
		writeFileSync(`${root}/package.json`, JSON.stringify(pkg("@x/root", "1.1.0")));
		git(root, "add", "-A");
		git(root, "commit", "-q", "-m", "two");
		const to = git(root, "rev-parse", "HEAD");
		expect(releasedPackages(root, from, to)).toEqual([{ name: "@x/root", version: "1.1.0", distTag: "latest" }]);
	});

	it("names a commit that is not one", async () => {
		const { root, write, before } = repo(
			{ "packages/a": pkg("@x/a", "1.0.0") },
			{ "packages/a": pkg("@x/a", "1.0.0") }
		);
		await write(before);
		git(root, "add", "-A");
		git(root, "commit", "-q", "-m", "one");
		expect(() => releasedPackages(root, "nope", "HEAD")).toThrow(/`nope` is not a commit/);
	});
});

describe("distTagOf", () => {
	it("is the prerelease identifier, else latest", () => {
		expect(distTagOf("5.0.0-alpha.577")).toBe("alpha");
		expect(distTagOf("5.0.0")).toBe("latest");
	});
});
