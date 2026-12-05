import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

/** What {@link runSyncTemplates} needs. */
export interface RunSyncTemplatesInput {
	/** The repo's config. */
	loaded: LoadedConfig;
	/** The runtime context; `org` names the organization that owns the template repos, `dryRun` writes nothing. */
	context: RuntimeContext;
	/** Write without asking (a workflow needs it). */
	yes?: boolean;
	/** Publish only these templates (folder names); every template when absent or empty. */
	only?: string[];
	/** The folder holding the templates. Defaults to `templates/` under the repo root. */
	templatesDir?: string;
	/** Builds the loader; tests pass one. */
	loader?: PluginLoader;
	/** Whether a terminal can be asked. Defaults to whether stdin is one. */
	interactive?: boolean;
	/** Asks the yes/no question. Defaults to an inquirer prompt. */
	confirm?: (message: string) => Promise<boolean>;
	/** Where the lines go. Defaults to the console. */
	print?: (line: string) => void;
}

/** What one template's sync did. */
export interface TemplateSyncResult {
	/** The template type: the folder's name. */
	name: string;
	/** The repository it is published to, `<org>/<name>-template`. */
	repo: string;
	/** `ok` it is in step, `fail` something went wrong, `skip` a dry run or a cancelled run. */
	status: "ok" | "fail" | "skip";
	/** Files made in the commit. */
	created: number;
	/** Files replaced in the commit. */
	updated: number;
	/** Files removed in the commit. */
	removed: number;
	/** The commit this run made, when it changed anything; absent when the repo was already up to date. */
	commit?: string;
	/** `true` when this run made the tag, `false` when it was already there. Absent when it did not get that far. */
	tagged?: boolean;
	/** `true` when this run made or moved the major tag (`templates-v1`), `false` when it was already at the same commit. Absent when it did not get that far. */
	majorMoved?: boolean;
	/** The pull request that carried the change, when the source opens one (the number in the repo). */
	pullRequest?: number;
	/** Why it failed, or why its pull request is not merged yet, when that is so. */
	reason?: string;
}

/** What a run did. */
export interface SyncTemplatesReport {
	/** `fail` when any template failed, `skip` when there was nothing to publish, `cancelled` when the answer was no. */
	status: "ok" | "fail" | "skip" | "cancelled";
	/** The group's version, once read. */
	version?: string;
	/** One entry per template folder. */
	templates: TemplateSyncResult[];
	/** Why it did not run, when that is so. */
	reason?: string;
}
