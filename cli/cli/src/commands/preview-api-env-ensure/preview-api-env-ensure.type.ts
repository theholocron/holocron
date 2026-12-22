import type { Deployment } from "../../plugin/index.js";

/** Input to {@link ensurePreviewApiEnv}. */
export interface EnsurePreviewApiEnvInput {
	deployment: Deployment;
	/** The deployment project of the app that gets the variable (the web or admin app, not the API). */
	project: string;
	/** The variable's name in that project (`NEXT_PUBLIC_RANDO_API_URL`). */
	name: string;
	/** The app folder's name whose preview host the variable points at (`api`), for the pattern's `<app>`. */
	apiApp: string;
	/** The pull request's head branch: the variable is scoped to it, and the host is made from it. */
	branch: string;
	/** Reads only, and says what would be done. */
	dryRun?: boolean;
}

/** What {@link ensurePreviewApiEnv} and {@link removePreviewApiEnv} did. */
export interface PreviewApiEnvReport {
	status: "ok" | "skip" | "fail" | "dry-run";
	/** The address the variable holds, when it is set. */
	url?: string;
	message: string;
}
