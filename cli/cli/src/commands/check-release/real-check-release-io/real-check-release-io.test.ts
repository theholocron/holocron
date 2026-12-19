import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { parseCommits, type RealCheckReleaseDeps, realCheckReleaseIo } from "./real-check-release-io.js";

const RS = "\u001e";
const US = "\u001f";

describe("parseCommits", () => {
	it("reads each record's hash, subject, body and the files git lists after it", () => {
		const out = `${RS}h1${US}feat: a${US}the body\n\nCloses #1${US}\n\nclients/a.ts\nclients/b.ts\n${RS}h2${US}fix: b${US}${US}\n\ncli/c.ts\n`;
		expect(parseCommits(out)).toEqual([
			{ hash: "h1", subject: "feat: a", body: "the body\n\nCloses #1", files: ["clients/a.ts", "clients/b.ts"] },
			{ hash: "h2", subject: "fix: b", body: "", files: ["cli/c.ts"] },
		]);
	});

	it("reads a commit that changed no file, and an empty log", () => {
		expect(parseCommits(`${RS}h1${US}chore: x${US}${US}\n`)).toEqual([
			{ hash: "h1", subject: "chore: x", body: "", files: [] },
		]);
		expect(parseCommits("")).toEqual([]);
		expect(parseCommits(`${RS}h1`)).toEqual([{ hash: "h1", subject: "", body: "", files: [] }]);
	});
});

describe("realCheckReleaseIo", () => {
	const git = (answer: (args: string[]) => { status: number; stdout?: string; stderr?: string }) => {
		const spawn = vi.fn((_c: string, args: string[], _o: unknown) => {
			const { status, stdout = "", stderr = "" } = answer(args);
			return { status, stdout, stderr };
		});
		const sleep = vi.fn(async () => {});
		const deps: RealCheckReleaseDeps = {
			spawn,
			sleep,
			releases: {
				spawn,
				fetch: async () => ({ status: 404, ok: false, json: async () => ({}) }),
				discover: () => [],
				nowMs: () => 0,
			},
		};
		return { spawn, sleep, io: realCheckReleaseIo("/repo", deps) };
	};

	it("reads the commits of a range, run in the repo", () => {
		const { io, spawn } = git(() => ({ status: 0, stdout: `${RS}h1${US}feat: a${US}${US}\n\nx.ts\n` }));
		expect(io.commits("v1..abc")).toEqual([{ hash: "h1", subject: "feat: a", body: "", files: ["x.ts"] }]);
		expect(spawn).toHaveBeenCalledWith(
			"git",
			expect.arrayContaining(["log", "--no-merges", "--name-only", "v1..abc"]),
			{
				cwd: "/repo",
				encoding: "utf8",
			}
		);
	});

	it("names the range and git's message when the log fails", () => {
		const { io } = git(() => ({ status: 128, stderr: "bad revision\n" }));
		expect(() => io.commits("v1..abc")).toThrow("git log v1..abc failed: bad revision");
	});

	it("resolves a branch to origin's commit first, then the local one", () => {
		const origin = git((args) =>
			args.includes("origin/main^{commit}") ? { status: 0, stdout: "aaa\n" } : { status: 1 }
		);
		expect(origin.io.resolveBranch("main")).toBe("aaa");
		const local = git((args) => (args.includes("main^{commit}") ? { status: 0, stdout: "bbb\n" } : { status: 1 }));
		expect(local.io.resolveBranch("main")).toBe("bbb");
	});

	it("throws when the branch is neither on origin nor here", () => {
		expect(() => git(() => ({ status: 1 })).io.resolveBranch("nope")).toThrow("no branch nope here or on origin");
	});

	it("fetches the tags from origin, and throws git's message when that fails", () => {
		const ok = git(() => ({ status: 0 }));
		ok.io.fetchTags();
		expect(ok.spawn).toHaveBeenCalledWith(
			"git",
			["fetch", "origin", "--tags", "--force", "--quiet"],
			expect.anything()
		);
		expect(() => git(() => ({ status: 1, stderr: "no network" })).io.fetchTags()).toThrow(
			"git fetch failed: no network"
		);
	});

	it("waits through the injected sleep", async () => {
		const { io, sleep } = git(() => ({ status: 0 }));
		await io.sleep(5);
		expect(sleep).toHaveBeenCalledWith(5);
	});

	it("keeps doctor releases' reads (tags, now)", () => {
		const { io } = git(() => ({ status: 0, stdout: "v1.0.0 1700000000\n" }));
		expect(io.tags()).toEqual([{ name: "v1.0.0", createdAt: 1700000000 }]);
	});

	it("defaults to the real git and a real timer", async () => {
		const io = realCheckReleaseIo(mkdtempSync(join(tmpdir(), "check-release-")));
		expect(() => io.resolveBranch("main")).toThrow();
		await expect(io.sleep(1)).resolves.toBeUndefined();
	});
});
