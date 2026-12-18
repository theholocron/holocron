import type { ResolvedHolocronConfig } from "../../config/index.js";
import { appInstance } from "../app-instance/index.js";

/**
 * The production project of a config's `deployment` provider: the `project` option when it sets one (a repository whose
 * projects are not named like its apps, such as `rando-api` for the app `api`), else the config's own name. It is the
 * reading `deploy` and `sync` use through `appInstance()`, so `setup` and the doctors name the same project they do.
 * With no single `deployment` provider there are no options, and the name is the config's.
 *
 * @param config - The resolved config.
 * @throws {ConfigError} For a `project` that is not a non-empty string, or any other bad `deployment` option
 * `appInstance()` reads.
 */
export function deploymentProject(config: ResolvedHolocronConfig): string {
	const deployment = config.providers.deployment;
	const options = deployment?.cardinality === "single" ? deployment.tuple.options : {};
	return appInstance(config.name, options, "production").project;
}
