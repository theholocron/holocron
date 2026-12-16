import type { ResolvedHolocronConfig } from "../../config/index.js";
import type { Source } from "../../plugin/index.js";

/**
 * Why custom-property sync does not apply to this repository, or `undefined` when it does. Two causes, both a skip and
 * never a failure: the config turns it off (`repo.properties.sync: false`), or the organization defines no custom
 * properties at all (a repository cannot set a value the organization has not defined). When the definitions cannot
 * be read, or the provider cannot say, it returns `undefined` and the step runs as before.
 */
export async function propertySyncSkip(
	config: Pick<ResolvedHolocronConfig, "repo">,
	source: Pick<Source, "orgHasPropertyDefinitions">
): Promise<string | undefined> {
	if (config.repo?.properties?.sync === false) {
		return "custom property sync is off (repo.properties.sync is false)";
	}
	if ((await source.orgHasPropertyDefinitions?.()) === false) {
		return "the organization defines no custom properties, so there is nothing to set (define them in the organization's Settings, Custom properties, or set repo.properties.sync to false)";
	}
	return undefined;
}
