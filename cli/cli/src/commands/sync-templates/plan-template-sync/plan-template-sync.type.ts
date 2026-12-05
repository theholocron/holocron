import type { SourceChange, SourceFileMode, SourceTreeEntry } from "../../../plugin/index.js";
import type { TemplateFile } from "../template-files/index.js";

/** What {@link planTemplateSync} takes. */
export interface PlanTemplateSyncInput {
	/** The template folder's files. */
	files: TemplateFile[];
	/** Every file the template repo's default branch holds, with its mode and blob sha. */
	remote: SourceTreeEntry[];
}

/** A file whose mode differs, or that is new with a mode other than `100644`. */
export interface TemplateModeChange {
	/** The file's path. */
	path: string;
	/** The mode the repo has; absent for a file the repo lacks. */
	from?: SourceFileMode;
	/** The mode the folder has. */
	to: SourceFileMode;
}

/** The difference between a template folder and its repo: the one commit that makes the repo equal to the folder. */
export interface TemplateSyncPlan {
	/** Every file to write and remove, for `commitFiles`; empty when the repo already equals the folder. */
	changes: SourceChange[];
	/** Files the repo lacks. */
	create: string[];
	/** Files the repo has with other content or another mode. */
	update: string[];
	/** Files the repo has and the folder no longer does. */
	remove: string[];
	/** The files among those above that are not plain `100644`, or whose mode changes. */
	modes: TemplateModeChange[];
}
