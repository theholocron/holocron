import { spawnSync } from "node:child_process";

import { type RealReleasesDeps, realReleasesIo } from "../../doctor-releases/index.js";
import type { CheckReleaseIo, ReleaseCommit } from "../check-release.type.js";

const RECORD = "\u001e";
const FIELD = "\u001f";

/** Reads `git log --name-only` output made with the format `<RS>%H<US>%s<US>%b<US>`: a record per commit, its files after the last field. */
export function parseCommits(output: string): ReleaseCommit[] {
	return output
		.split(RECORD)
		.filter((record) => record.trim() !== "")
		.map((record) => {
			const [hash = "", subject = "", body = "", files = ""] = record.split(FIELD);
			return {
				hash: hash.trim(),
				subject: subject.trim(),
				body,
				files: files
					.split("\n")
					.map((file) => file.trim())
					.filter((file) => file !== ""),
			};
		});
}

/** The effects `realCheckReleaseIo()` adds to `doctor releases`', so a test can stand in for them. */
export interface RealCheckReleaseDeps {
	/** Runs a command; the real one is `spawnSync`. */
	spawn: RealReleasesDeps["spawn"];
	/** Waits that many milliseconds. */
	sleep: (ms: number) => Promise<void>;
	/** The effects of the part shared with `doctor releases` (tags, npm, the workspace). */
	releases?: RealReleasesDeps;
}

const defaultDeps: RealCheckReleaseDeps = {
	spawn: (command, args, options) => spawnSync(command, args, options),
	sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

/** `check release`'s inputs from the real git checkout under `repoRoot`, the npm registry and the workspace. */
export function realCheckReleaseIo(repoRoot: string, deps: RealCheckReleaseDeps = defaultDeps): CheckReleaseIo {
	const git = (args: string[]): { ok: boolean; out: string; err: string } => {
		const result = deps.spawn("git", args, { cwd: repoRoot, encoding: "utf8" });
		return { ok: result.status === 0, out: result.stdout, err: result.stderr.trim() };
	};
	return {
		...realReleasesIo(repoRoot, deps.releases),
		commits: (range) => {
			const result = git([
				"log",
				"--no-merges",
				"--name-only",
				`--format=${RECORD}%H${FIELD}%s${FIELD}%b${FIELD}`,
				range,
			]);
			if (!result.ok) throw new Error(`git log ${range} failed: ${result.err}`);
			return parseCommits(result.out);
		},
		resolveBranch: (branch) => {
			for (const ref of [`origin/${branch}`, branch]) {
				const result = git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
				if (result.ok) return result.out.trim();
			}
			throw new Error(`no branch ${branch} here or on origin`);
		},
		fetchTags: () => {
			const result = git(["fetch", "origin", "--tags", "--force", "--quiet"]);
			if (!result.ok) throw new Error(`git fetch failed: ${result.err}`);
		},
		sleep: deps.sleep,
	};
}
