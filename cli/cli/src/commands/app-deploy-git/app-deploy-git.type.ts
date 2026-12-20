import type { Logger } from "@theholocron/observability/core";

import type { AppDeployLoad } from "../app-deploy/app-deploy.type.js";
import type { DomainWaitOptions } from "../app-domain-assigned/index.js";
import type { AppTarget } from "../app-env/index.js";
import type { AppInstance } from "../app-instance/index.js";
import type { runDeploy } from "../deploy/index.js";

/** Input to {@link runAppDeployGit}. */
export interface RunAppDeployGitInput {
	/** The app folder's name, for the report. */
	appName: string;
	/** The targets to deploy to, each with the project it goes to. */
	instances: { target: AppTarget; instance: AppInstance }[];
	/** A full commit SHA or a branch name the provider builds. */
	ref: string;
	/** The app's loaded config, context and plugin loader. */
	loaded: AppDeployLoad;
	/** What a preview is tagged with (`HOLOCRON_PREVIEW_KEY`); a deployment to a named target is never tagged. */
	previewKey?: string;
	/** The pull request's head branch; with the deployment's `previewDomain` a preview gets a host assigned to it. */
	previewBranch?: string;
	/** Build without the provider's build cache (`--no-cache`). */
	noCache?: boolean;
	/** How long to wait for a custom domain to move to a ready deployment; tests replace the clock. */
	domainWait?: DomainWaitOptions;
	print: (line: string) => void;
	logger?: Logger;
	/** Triggers the deployment and waits for it (`runDeploy`). */
	deploy: typeof runDeploy;
}
