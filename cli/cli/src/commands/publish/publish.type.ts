export type PublishPrint = (line: string) => void;

export type PublishExecResult = {
	exitCode: number;
	stdout: string;
	stderr: string;
};

/** A stage `npm stage list` reports: staged, not yet approved or rejected. */
export interface PendingStage {
	id: string;
	name: string;
	version: string;
	status: string;
}

export type PublishStatus = "ok" | "fail" | "dry-run";

export interface PublishReport {
	status: PublishStatus;
	message?: string;
	/** Packages that the publish step targeted. */
	packageNames: readonly string[];
	/** With an npm token: each package staged and the id `npm stage approve` takes. Nothing is public until approved. */
	staged?: readonly { name: string; version: string; id: string; resumed?: boolean }[];
}
