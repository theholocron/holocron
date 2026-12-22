import type { LoadedConfig } from "../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../plugin/index.js";
import type { AppEnv } from "../app-env/index.js";
import type { AppMigrate, MigrateReport } from "../app-migrate/index.js";
import type { BuildAppResult } from "../build-app/index.js";
import type { runDeploy, runDeployFromFiles } from "../deploy/index.js";
import type { StageDeployInput, StageDeployReport } from "../deploy-stage/deploy-stage.type.js";
import type { WorkspaceApp } from "../resolve-app/index.js";

/** What {@link RunAppDeployInput.load} gives back. */
export interface AppDeployLoad {
	/** The app's config, loaded in its own folder (the provider and its options come from it). */
	loaded: LoadedConfig;
	context: RuntimeContext;
	/** The plugin loader over the app's config. */
	loader: PluginLoader;
}

/** What {@link RunAppDeployInput.migrate} is asked to run. */
export interface AppMigrateRequest {
	/** The app's `deployment` option `migrate`. */
	migrate: AppMigrate;
	/** Whether the run is a dry run. */
	dryRun: boolean;
	print: (line: string) => void;
}

/** Input to {@link runAppDeploy}. */
export interface RunAppDeployInput {
	app: WorkspaceApp;
	env: AppEnv;
	/**
	 * Loads the app's own config, the runtime context and the plugin loader over them. Called only for an app that has
	 * something to deploy, so an app with no config is never loaded.
	 */
	load: () => Promise<AppDeployLoad>;
	print?: (line: string) => void;
	/** Builds the app (`buildApp`). */
	build: (dir: string) => BuildAppResult;
	/** Stages the payload (`stageDeploy`). */
	stage: (input: StageDeployInput) => StageDeployReport;
	/** Deploys the staged files (`runDeployFromFiles`). */
	deployFiles: typeof runDeployFromFiles;
	/** Triggers a git-source deployment of a ref and waits for it (`runDeploy`), for an app whose `source` is `git`. */
	deployGit: typeof runDeploy;
	/**
	 * The commit SHA or branch a `source: "git"` app is deployed from (`--ref`). Required for such an app and refused
	 * for any other, which builds the checkout it runs in.
	 */
	ref?: string;
	/**
	 * Builds without the provider's build cache (`--no-cache`). Only a `source: "git"` app has one to skip, so it is
	 * refused for any other, which is built on this machine.
	 */
	noCache?: boolean;
	/**
	 * Runs the app's `migrate` command before anything is deployed (`runMigrate`, bound to the workspace root, the
	 * environment and `--no-migrate`). Needed only for an app whose `deployment` option `migrate` is set.
	 */
	migrate?: (request: AppMigrateRequest) => MigrateReport;
	/** What a git-source preview is tagged with (`HOLOCRON_PREVIEW_KEY`), so `deploy cleanup-preview` finds it. */
	previewKey?: string;
	/** The pull request's head branch (`HOLOCRON_PREVIEW_BRANCH`), for the per-branch preview domain. */
	previewBranch?: string;
	/**
	 * Points a git-source preview at the pull request's own API preview (#3420): the variable to set (`HOLOCRON_PREVIEW_API_ENV`)
	 * and the app whose preview host it holds (`HOLOCRON_PREVIEW_API_APP`, left out when the API label is not on the pull request).
	 */
	previewApi?: { env: string; app?: string };
}

/** What {@link runAppDeploy} did. */
export interface AppDeployReport {
	/** `nothing` when the app has nothing to deploy, `dry-run` when it wrote nothing. */
	status: "ok" | "fail" | "dry-run" | "nothing";
	message: string;
}
