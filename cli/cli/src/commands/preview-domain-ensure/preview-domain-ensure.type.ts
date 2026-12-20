import type { Deployment, Dns } from "../../plugin/index.js";

/** Input to {@link ensurePreviewDomain}. */
export interface EnsurePreviewDomainInput {
	deployment: Deployment;
	/** The `dns` provider, when the config has one; without it the host is attached and the record is left to the caller. */
	dns?: Dns;
	/** The deployment project the host is attached to. */
	project: string;
	/** The app folder's name, for a pattern with `<app>`. */
	app: string;
	/** The pull request's head branch. */
	branch: string;
	/** Reads only, and says what would be done. */
	dryRun?: boolean;
}

/** What {@link ensurePreviewDomain} and {@link removePreviewDomain} did. */
export interface PreviewDomainReport {
	status: "ok" | "skip" | "fail" | "dry-run";
	/** The host, when the pattern was usable. */
	hostname?: string;
	message: string;
}
