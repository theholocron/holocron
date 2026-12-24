import { execFileSync } from "node:child_process";

import { discoverPublicPackageEntries } from "../../publish/discover-public-package-entries.js";
import type { ReleasedPackage } from "./released-packages.type.js";

/** The file at `rev`, or `undefined` when the commit has no such file. */
function showAt(cwd: string, rev: string, path: string): string | undefined {
	try {
		return execFileSync("git", ["show", `${rev}:${path}`], {
			cwd,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"],
		});
	} catch {
		return undefined;
	}
}

function versionAt(cwd: string, rev: string, dir: string): { version?: string; private?: boolean } {
	const path = dir === "." ? "package.json" : `${dir.replace(/^\.\//, "")}/package.json`;
	const text = showAt(cwd, rev, path);
	if (text === undefined) return {};
	try {
		const manifest = JSON.parse(text) as { version?: string; private?: boolean };
		return { version: manifest.version, private: manifest.private };
	} catch {
		return {};
	}
}

/** The dist-tag a version publishes under: its prerelease identifier (`5.0.0-alpha.3` is `alpha`), else `latest`. */
export function distTagOf(version: string): string {
	const pre = version.split("-").slice(1).join("-");
	return pre ? pre.split(".")[0]! : "latest";
}

/**
 * The public packages a release published: those whose `version` differs between `from` and `to`. Private packages
 * and apps (deployed, not versioned) are left out. The packages and their folders are the working tree's, read the
 * way `publish package` reads them, and each manifest is read from the two commits with git, so the working tree
 * needs no particular checkout. With no `from` (a first release) every public package counts.
 *
 * @param cwd - The repository root.
 * @param from - The commit the release started from; empty for none.
 * @param to - The release commit.
 * @throws When `to` (or a non-empty `from`) is not a commit of the repository.
 */
export function releasedPackages(cwd: string, from: string | undefined, to: string): ReleasedPackage[] {
	for (const rev of [from, to]) {
		if (!rev) continue;
		try {
			execFileSync("git", ["rev-parse", "--verify", "--quiet", `${rev}^{commit}`], {
				cwd,
				stdio: ["ignore", "pipe", "ignore"],
			});
		} catch {
			throw new Error(`\`${rev}\` is not a commit of this repository`);
		}
	}
	const released: ReleasedPackage[] = [];
	for (const entry of discoverPublicPackageEntries(cwd)) {
		if (entry.dir.replace(/^\.\//, "").startsWith("apps/")) continue;
		const after = versionAt(cwd, to, entry.dir);
		if (!after.version || after.private) continue;
		const before = from ? versionAt(cwd, from, entry.dir).version : undefined;
		if (before === after.version) continue;
		released.push({ name: entry.name, version: after.version, distTag: distTagOf(after.version) });
	}
	return released.sort((a, b) => a.name.localeCompare(b.name));
}
