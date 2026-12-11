import type { ResolvedHolocronConfig } from "../../config/index.js";
import type { Ci, PluginLoader } from "../../plugin/index.js";
import { describeProviderError } from "../setup/describe-provider-error/index.js";
import type { DynamicConfigRead } from "./read-dynamic-config.type.js";

/**
 * Reads whether the CircleCI project runs dynamic configuration, for `setup` and `doctor ci` (#3198). Only a
 * `side-by-side` config is a setup configuration, so for anything else this answers `undefined` and loads and calls
 * nothing. The plugin is loaded by name, as for `cutover ci`: GitHub stays the `ci` provider. It never throws; what
 * cannot be asked is `unknown` with the reason.
 *
 * `cliToken` is the `--token circleci=<TOKEN>` value, and the only `--token` the plugin gets: a bare `--token`, which
 * `setup` is run with for GitHub, must not be sent to CircleCI.
 */
export async function readDynamicConfig(
	config: Pick<ResolvedHolocronConfig, "ci">,
	loadedLoader: () => Promise<PluginLoader>,
	cliToken?: string
): Promise<DynamicConfigRead | undefined> {
	if (config.ci?.circleci?.mode !== "side-by-side") return undefined;
	try {
		const loader = await loadedLoader();
		const ci = (await loader.loadNamedCapability("circleci", { cliToken }, "ci")) as Ci;
		if (!ci.getDynamicConfig || !ci.enableDynamicConfig) {
			return { state: "unknown", reason: "this version of the CircleCI plugin cannot read the setting" };
		}
		if (await ci.getDynamicConfig()) return { state: "on" };
		return { state: "off", enable: () => ci.enableDynamicConfig!() };
	} catch (err) {
		return { state: "unknown", reason: describeProviderError(err) };
	}
}
