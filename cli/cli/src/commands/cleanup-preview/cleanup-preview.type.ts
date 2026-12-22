import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../config/index.js";
import { PluginLoader, type PullRequest, type RuntimeContext } from "../../plugin/index.js";
import type { PreviewApiEnvReport } from "../preview-api-env-ensure/index.js";
import type { PreviewDomainReport } from "../preview-domain-ensure/index.js";

export interface RunCleanupPreviewInput {
	loaded: LoadedConfig;
	context: RuntimeContext;
	/** PR number to look up on the source provider. */
	prNumber: number;
	/**
	 * "owner/name" override — when provided, the PR is looked up in this repo
	 * instead of the one the source plugin is scoped to.
	 */
	repo?: string;
	/** The deployment project: a Cloudflare Pages project name (e.g. "theholocron-preview") or a Vercel project. */
	project: string;
	/**
	 * Delete every deployment found, with no checklist (CI). A pull request that is still open is refused: deleting its
	 * previews would break the live preview link, and nobody is there to confirm it.
	 */
	yes?: boolean;
	/**
	 * The caller knows the pull request is closed (the workflow runs on `closed`): skip the `source` lookup, which a
	 * config with no `source` provider (an app's, such as Sentinel's) cannot do. The branch alias then comes from `repo`.
	 */
	closed?: boolean;
	/**
	 * The app folder's name, for a deployment `previewDomain` with `<app>`: the host the pull request's preview was
	 * given is removed with its previews. Left out, a pattern with `<app>` removes nothing.
	 */
	app?: string;
	/**
	 * The pull request's head branch (`HOLOCRON_PREVIEW_BRANCH`), which the preview host is found by. With a looked-up
	 * pull request its own branch is used when this is left out.
	 */
	headBranch?: string;
	/**
	 * The variable a web or admin preview was pointed at its pull request's API preview with (#3420): its value scoped
	 * to the pull request's branch is removed once the pull request is closed. Left out, no variable is touched.
	 */
	apiEnv?: string;
	loader?: PluginLoader;
	print?: (line: string) => void;
	/** Structured-logging sink — sibling of `print`. Defaults to the command-bound root. */
	logger?: Logger;
}

export interface CleanupPreviewReport {
	pr: PullRequest;
	/** Branch alias the previews are found by (e.g. "holocron-pr-42"). */
	branch: string;
	found: number;
	deleted: number;
	status: "ok" | "none" | "aborted" | "fail";
	message?: string;
	/** What happened to the pull request's preview domain, when the deployment provider has a `previewDomain`. */
	domain?: PreviewDomainReport;
	/** What happened to the branch-scoped API address variable, when `apiEnv` was given. */
	apiEnv?: PreviewApiEnvReport;
}
