import type { PluginToken } from "../auth/index.js";
import { tokenExpectations } from "../token-expectations/index.js";
import type { TokenGuide } from "./instance-token-guide.type.js";

/**
 * For each name only a person can make, where to make it and what it needs: the plugin's own declaration of the token
 * (`PluginToken`: the vendor page, and the permissions its layer's token must and must not carry, read through
 * `tokenExpectations()`). A layer a token has no rules for yet (`preview` is new) reads `prod`'s, and `from` says so. A
 * name no plugin declares is listed with nothing more, because inventing a vendor page would be worse than none.
 *
 * @param names - The `person` names of `instanceInputs()`.
 * @param tokens - Every token the loaded plugins declare.
 * @param layer - The instance's layer (`preview`).
 */
export function instanceTokenGuide(
	names: readonly string[],
	tokens: readonly PluginToken[],
	layer: string
): TokenGuide[] {
	return names.map((name): TokenGuide => {
		const token = tokens.find((candidate) => candidate.envName === name || candidate.vendorEnvName === name);
		if (!token) return { name, declared: false, required: [], absent: [] };
		const rules = tokenExpectations([token]);
		const own = rules.find((rule) => rule.layer === layer) ?? rules.find((rule) => rule.layer === "prod");
		return {
			name,
			declared: true,
			...(token.page ? { page: token.page } : {}),
			required: own ? [...own.required] : [],
			absent: own ? [...own.absent] : [],
			...(own ? { from: own.layer } : {}),
		};
	});
}
