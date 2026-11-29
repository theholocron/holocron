import type { LoadedConfig } from "../../../config/index.js";
import type { runGithubAppCreate } from "../../github-app-create/index.js";
import type { resolveApp } from "../../resolve-app/index.js";

/** The collaborators of {@link createAppSeam}; each defaults to the real one. */
export interface CreateAppSeamDeps {
	resolveApp: typeof resolveApp;
	loadConfig: (cwd: string) => Promise<LoadedConfig>;
	runGithubAppCreate: typeof runGithubAppCreate;
	/** Whether there is a terminal to ask on. Defaults to `process.stdin.isTTY`. */
	interactive: () => boolean;
}
