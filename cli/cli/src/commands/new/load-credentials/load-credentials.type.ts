import type { LoadedConfig } from "../../../config/index.js";
import type { PluginImporter } from "../../../plugin/index.js";

/** What {@link loadCredentials} needs: the folder whose config names the credentials providers, and seams for tests. */
export interface LoadCredentialsInput {
	/** The folder of the repository `new repo` is run from: its config and its `origin` remote name the Environments. */
	dir: string;
	/** The organization, when `--org` names one. */
	org?: string;
	/** Replaces reading the config of `dir`, for tests. */
	load?: (dir: string) => Promise<LoadedConfig>;
	/** Replaces reading the `<org>/<repo>` of `dir`'s `origin` remote, for tests. */
	repoSlug?: (dir: string) => Promise<string>;
	/** Replaces the dynamic import of the plugin package, for tests. */
	importer?: PluginImporter;
}

/** What {@link loadCredentials} found out. */
export interface LoadedCredentials {
	/** The `<org>/<repo>` of the repository the Environments belong to; none when its remote cannot be read. */
	slug?: string;
}
