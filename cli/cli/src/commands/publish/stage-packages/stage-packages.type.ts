import type { PublicPackageEntry } from "../public-package-entry.type.js";
import type { PublishExecResult, PublishPrint } from "../publish.type.js";

export interface StagedPackage {
	name: string;
	version: string;
	/** The id `npm stage approve` takes. */
	id: string;
	/** True when the stage was already pending (found by `npm stage list`), so nothing was uploaded for it this run. */
	resumed?: boolean;
}

export interface StagePackagesInput {
	entries: readonly PublicPackageEntry[];
	cwd: string;
	tag: string;
	/** The stage-only token. Handed to each child in its environment only; never printed. */
	token: string;
	exec: (
		cmd: string,
		args: string[],
		opts: { cwd: string; env?: Record<string, string> }
	) => Promise<PublishExecResult>;
	print: PublishPrint;
}

/** `ok` with every package staged, or `fail` at the first one that is not (what was staged before it is kept). */
export type StagePackagesResult =
	{ ok: true; staged: StagedPackage[] } | { ok: false; staged: StagedPackage[]; message: string };
