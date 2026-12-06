import type { PluginImporter } from "../../../plugin/index.js";

/** What {@link loadSource} needs: where the new repository goes, the admin token, and a seam for tests. */
export interface LoadSourceInput {
	/** The organization (or account) that will own the new repository. */
	org: string;
	/** The new repository's name. */
	name: string;
	/** The directory the command runs in. */
	cwd: string;
	/** The admin token, given to the plugin as its token for this run. */
	token: string;
	/** Replaces the dynamic import of the plugin package, for tests. */
	importer?: PluginImporter;
}
