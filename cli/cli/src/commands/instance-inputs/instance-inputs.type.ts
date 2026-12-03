import type { InstanceDeclaration } from "../instance-declaration/index.js";
import type { DeployFilter } from "../secrets-sync/deploy-filter/index.js";

/** Where one name of an instance's Environment gets its value. */
export type InstanceSource =
	/** Made up by the CLI (`GENERATED_SECRETS`). */
	| "generate"
	/** A fixed, non-secret constant from the declaration. */
	| "value"
	/** Read from the `prod` layer's Environment, when the entry is not concealed. */
	| "copy"
	/** One of the GitHub App's credentials, which `new github-app` returns. */
	| "app"
	/** Only a person can make it: a token a vendor issues. */
	| "person";

/** One name of the instance's Environment and where its value comes from. Never carries a secret. */
export interface InstanceInput {
	name: string;
	source: InstanceSource;
	/** The constant, for a `value` source. */
	value?: string;
}

export interface InstanceInputsInput {
	/** The app's name, for the messages. */
	app: string;
	/** `instanceDeclaration()` of the app's `deployment` options. */
	declaration: InstanceDeclaration;
	/** What the layer's `repo.secrets.deploy` entry lets the instance hold. */
	filter: DeployFilter;
	/** The names the GitHub App's credentials are written as (`SENTINEL_GITHUB_APP_ID`, the key, the webhook secret). */
	appNames: readonly string[];
}
