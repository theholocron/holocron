import { ConfigError } from "@theholocron/kyber/config";

import type { DeployFilter } from "../secrets-sync/deploy-filter/index.js";
import type { InstanceInput, InstanceInputsInput } from "./instance-inputs.type.js";

/** Whether the layer's deploy filter lets the instance hold `name`: listed, or under a prefix. */
function allowed(filter: DeployFilter, name: string): boolean {
	return filter.keys.includes(name) || filter.prefixes.some((prefix) => name.startsWith(prefix));
}

/**
 * Gives every name of an app's preview instance one source (spec `tech-new-instance-command`): made up, a constant, copied
 * from `prod`, one of the GitHub App's credentials, or a person's. The names are the declaration's lists, the App's
 * credential names and every `keys` entry of the layer's deploy filter, which is the one list of what the instance may
 * hold, so anything the filter lists that nothing else sources is the person's to make. Pure: it reads no Environment.
 *
 * @param input - The declaration, the layer's deploy filter and the App's credential names.
 * @returns The names in the order generate, value, copy, app, person; the last in the filter's order.
 * @throws {ConfigError} For a name that two lists claim, or one the filter would not let the instance hold (it would be
 * made and then never deployed).
 */
export function instanceInputs(input: InstanceInputsInput): InstanceInput[] {
	const { app, declaration, filter, appNames } = input;
	const found: InstanceInput[] = [
		...declaration.generate.map((name): InstanceInput => ({ name, source: "generate" })),
		...Object.entries(declaration.values).map(([name, value]): InstanceInput => ({ name, source: "value", value })),
		...declaration.copy.map((name): InstanceInput => ({ name, source: "copy" })),
		...appNames.map((name): InstanceInput => ({ name, source: "app" })),
	];
	for (const [index, entry] of found.entries()) {
		const earlier = found.slice(0, index).find((other) => other.name === entry.name);
		if (earlier) {
			throw new ConfigError(
				`${app}: ${entry.name} is sourced twice, as ${earlier.source} and as ${entry.source}`
			);
		}
		if (!allowed(filter, entry.name)) {
			throw new ConfigError(
				`${app}: ${entry.name} is sourced (${entry.source}) but the layer's \`repo.secrets.deploy\` entry would not send it to the deployment`
			);
		}
	}
	const rest = filter.keys
		.filter((name) => !found.some((entry) => entry.name === name))
		.map((name): InstanceInput => ({ name, source: "person" }));
	return [...found, ...rest];
}
