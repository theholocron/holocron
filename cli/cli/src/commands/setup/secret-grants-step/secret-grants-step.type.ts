import type { RepoSecretGrant } from "../../../config/index.js";
import type { PluginLoader } from "../../../plugin/index.js";

/** What {@link secretGrantsStep} needs. */
export interface SecretGrantsStepInput {
	/** `repo.secrets.grant`. None or an empty list: no step at all. */
	grants: readonly RepoSecretGrant[] | undefined;
	/** The loaded plugins, for the `secrets` provider. */
	loader: PluginLoader;
	dryRun: boolean;
}
