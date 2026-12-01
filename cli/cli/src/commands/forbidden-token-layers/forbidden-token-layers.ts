import { ConfigError } from "@theholocron/kyber/config";

import { ENVIRONMENT_LAYERS, isEnvironmentLayer } from "../../credentials-environments/index.js";
import type { PluginToken } from "../auth/index.js";
import type { TokenExpectationFilter } from "../token-expectations/index.js";
import type { ForbiddenTokenLayer } from "./forbidden-token-layers.type.js";

/**
 * Reads the layers a plugin's tokens forbid (`TokenExpectation.forbiddenLayers`, #2825) as one entry per token and
 * layer, in the order of `ENVIRONMENT_LAYERS`: the Environments that must not hold the token at all. A separate reader
 * from `tokenExpectations()`, which lists only the layers that hold a token, so the probes, the rotation readers and the
 * docs check never see a forbidden layer. A token with no `forbiddenLayers` yields nothing.
 *
 * @throws {ConfigError} For a layer that is not one of `ENVIRONMENT_LAYERS` (every layer word reads a vault
 * Environment, so none is left out), and for a layer a token is both declared for (`layers`, or a key of
 * `permissions`) and forbids: the declaration contradicts itself.
 */
export function forbiddenTokenLayers(
	tokens: readonly PluginToken[],
	filter: TokenExpectationFilter = {}
): ForbiddenTokenLayer[] {
	const found: ForbiddenTokenLayer[] = [];
	for (const token of tokens) {
		const { forbiddenLayers: forbidden, layers = [], permissions = {} } = token.expect ?? {};
		if (!forbidden || (filter.envName !== undefined && token.envName !== filter.envName)) continue;
		const unknown = forbidden.find((layer) => !isEnvironmentLayer(layer));
		if (unknown !== undefined) {
			throw new ConfigError(
				`${token.envName} forbids the layer ${JSON.stringify(unknown)}: use one of ${ENVIRONMENT_LAYERS.join(", ")}`
			);
		}
		const declaredFor = ENVIRONMENT_LAYERS.filter((layer) => layers.includes(layer) || permissions[layer]);
		const both = declaredFor.find((layer) => forbidden.includes(layer));
		if (both !== undefined) {
			throw new ConfigError(`${token.envName} is both declared for and forbidden in the ${both} layer`);
		}
		for (const layer of ENVIRONMENT_LAYERS) {
			if (!forbidden.includes(layer) || (filter.layer !== undefined && filter.layer !== layer)) continue;
			found.push({ envName: token.envName, layer, declaredFor });
		}
	}
	return found;
}
