import type { Secrets, SecretScope } from "@theholocron/cli";

import type { CircleciClient } from "../rest.js";
import { type CircleciTarget, requireSlug } from "../target.js";

/** CircleCI has one place here, the project: its only scope is the repository's. */
function assertProject(scope: SecretScope): void {
	if (scope.kind !== "repo") {
		throw new Error(`the CircleCI plugin writes project environment variables only, not ${scope.kind} secrets`);
	}
}

/**
 * The CircleCI implementation of the `secrets` capability (#3160): the project's environment variables, which every
 * job of the project reads. `holocron sync secrets` loads it by name for the `scope: "circleci"` entries. Contexts are
 * not used, and nothing is ever deleted.
 */
export class CircleciSecrets implements Secrets {
	/** Capability key, always `"secrets"`. */
	readonly key = "secrets" as const;
	/** Provider name, always `"circleci"`. */
	readonly providerName = "circleci";

	constructor(
		private readonly client: () => CircleciClient,
		private readonly target: CircleciTarget | undefined
	) {}

	/** The names of the project's environment variables. CircleCI returns their values masked; they are dropped. */
	async listSecrets(scope: SecretScope): Promise<string[]> {
		assertProject(scope);
		return (await this.client().projects.envVars(requireSlug(this.target))).map((variable) => variable.name);
	}

	/** Creates or replaces a project environment variable. */
	async setSecret(scope: SecretScope, name: string, value: string): Promise<void> {
		assertProject(scope);
		await this.client().projects.createEnvVar(requireSlug(this.target), name, value);
	}

	/** Always refuses: Holocron never deletes a CircleCI variable as a secret. */
	async deleteSecret(_scope: SecretScope, name: string): Promise<void> {
		throw new Error(`Holocron does not delete CircleCI secrets: remove ${name} in CircleCI's Project Settings`);
	}
}
