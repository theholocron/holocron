import { execFileSync } from "node:child_process";

import { library } from "@theholocron/tsdown-config/presets/library";

/**
 * The workspace packages Sentinel imports, inlined into `dist/` instead of
 * left for Vercel to `npm install` (holocron#922). They're versioned in
 * lockstep with the repo, and Vercel installs a version from npm, so a
 * deploy made between a merge and its release pinned the *previous*
 * release: Sentinel's code imported `mergeTasksLayers` (holocron#917) from
 * an astromech that didn't have it yet, and every webhook crashed. Inlined,
 * `dist/` carries exactly the workspace code it was built and tested with.
 *
 * Only their own code is inlined. Every other bare import (their npm
 * dependencies included) stays external: `@theholocron/cli` reaches a
 * platform-specific native binary (`@napi-rs/keyring`), which must be
 * installed on Vercel's Linux runtime, not bundled from the build machine.
 * `holocron deploy stage` checks each external is a declared
 * dependency, so the trimmed deploy `package.json` installs it.
 */
const INLINED = /^@theholocron\/(?:astromech|datapad|cli)(?:\/|$)/;

/**
 * The size check's limit for this bundle. The preset's 512KB is sized for a thin package that bundles nothing, and
 * Sentinel's bundle is 511KB because it inlines the packages above on purpose, so any feature would have failed the
 * build. 600KB keeps the check's purpose, catching a dependency inlined by mistake (that adds megabytes), and leaves
 * room to grow; raise it again, with the same reasoning, if Sentinel's own code outgrows it.
 *
 * Raised to 700KB (SPEC-0099, holocron#2426): the `ci` aggregate handler and the astromech `postAggregate()` it inlines
 * took the bundle from 582KB to 610KB, past 600KB, with nothing inlined by mistake. 700KB leaves about the same room
 * again, and a dependency inlined by mistake still adds far more than that.
 *
 * Raised to 750KB (holocron#2748): the board and the #prs feed now read a repository's required checks when it has no
 * aggregate, which inlines the astromech verdict, the `required-checks` action and the CLI's list helpers, about 16KB of
 * code after the doc comments were trimmed. The bundle was 690KB before, so 750KB leaves about the same room again.
 *
 * Raised to 800KB (holocron#3176): the CircleCI config generator that astromech inlines grew a shadow workflow, which
 * with the switch task and the config checks took the bundle to 750.7KB, past 750KB, with nothing inlined by mistake.
 *
 * Raised to 850KB (holocron#3356, #3349): the bundle was 786.6KB and is now 795.8KB. Nearly all of the 9.1KB is in the
 * inlined astromech entry, which embeds every workflow template as a string: the `deploy-app` reusable (6.9KB) and its
 * two thin callers from #3356, plus the registry entry. Sentinel reads none of them at run time, but astromech ships
 * them in the one entry Sentinel imports, so they are inlined with it. A build elsewhere measured 800.3KB, past the old
 * limit, so 850KB leaves room for that spread and for about the same growth again.
 */
const MAX_BUNDLE_BYTES = 850_000;

/** The commit being built, which `GET /api/health` reports so a deploy can tell its own build is the one served. */
function commit(): string {
	try {
		return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
	} catch {
		return "unknown";
	}
}

export default library(
	{
		define: { __SENTINEL_COMMIT__: JSON.stringify(commit()) },
		deps: {
			// Bare specifiers (including `node:` builtins) other than the inlined
			// packages; relative and already-resolved absolute paths are bundled.
			neverBundle: (id: string) => /^[^./]/.test(id) && !INLINED.test(id),
			alwaysBundle: [INLINED],
		},
	},
	{ maxBundleBytes: MAX_BUNDLE_BYTES }
);
