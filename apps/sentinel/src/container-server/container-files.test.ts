import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/** A file in the repository, by its path from the root. */
function repoFile(path: string): string {
	return readFileSync(fileURLToPath(new URL(`../../../../${path}`, import.meta.url)), "utf8");
}

const dockerfile = repoFile("apps/sentinel/container/Dockerfile");

/** The default of an `ARG NAME=value` line in the Dockerfile. */
function argDefault(name: string): string | undefined {
	return new RegExp(`^ARG ${name}=(\\S+)`, "m").exec(dockerfile)?.[1];
}

describe("the container files (holocron#3172)", () => {
	it("pins the Node major the repository uses", () => {
		const major = repoFile(".node-version").trim().split(".")[0];
		expect(argDefault("NODE_VERSION")).toBe(major);
	});

	it("pins the pnpm version the repository's packageManager names", () => {
		const packageManager = (JSON.parse(repoFile("package.json")) as { packageManager: string }).packageManager;
		const version = /^pnpm@(\d+\.\d+\.\d+)/.exec(packageManager)?.[1];
		expect(version).toBeDefined();
		expect(argDefault("PNPM_VERSION")).toBe(version);
	});

	it("starts the entry that is in the repository, as the exec form so Node receives SIGTERM", () => {
		expect(dockerfile).toMatch(/^CMD \["node", "container\/serve\.mjs"\]$/m);
		expect(existsSync(fileURLToPath(new URL("../../container/serve.mjs", import.meta.url)))).toBe(true);
		expect(dockerfile).toMatch(/^STOPSIGNAL SIGTERM$/m);
	});

	it("runs as a user that is not root", () => {
		expect(dockerfile).toMatch(/^USER node$/m);
	});

	it("keeps secrets and what the image rebuilds out of the build context", () => {
		const ignore = repoFile("apps/sentinel/container/Dockerfile.dockerignore");
		for (const pattern of ["**/node_modules", "**/dist", "**/.env", "**/.env.*", ".holocron/.private", ".git"]) {
			expect(ignore.split("\n")).toContain(pattern);
		}
	});

	it("lists, in the docs, exactly the crons vercel.json has", () => {
		const crons = (
			JSON.parse(repoFile("apps/sentinel/vercel.json")) as { crons: { path: string; schedule: string }[] }
		).crons;
		const fromJson = crons.map(
			(cron) => `${new URL(cron.path, "http://x").searchParams.get("task")} ${cron.schedule}`
		);

		const docs = repoFile("docs/src/content/docs/sentinel.mdx");
		const section = docs.slice(docs.indexOf("**The crons.**"), docs.indexOf("**What a container does not give.**"));
		const fromDocs = [...section.matchAll(/^\| `([a-z-]+)`\s*\| `([^`]+)`\s*\|$/gm)].map(
			(row) => `${row[1]} ${row[2]}`
		);

		expect(fromDocs.length).toBeGreaterThan(0);
		expect(fromDocs).toEqual(fromJson);
	});
});
