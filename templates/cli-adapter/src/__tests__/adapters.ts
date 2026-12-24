// An Adapters set for a test: the fake registry, or `null` for the case where the token is not set.

import type { Adapters } from "../config";
import { MissingConfigError } from "../domain/errors";
import type { RegistryProvider } from "../domain/registry";

export function adaptersWith(registry: RegistryProvider | null): Adapters {
	return {
		registry: () => {
			if (!registry) throw new MissingConfigError("EXAMPLE_API_TOKEN", "registry");
			return registry;
		},
	};
}

export const exit = (code: number): never => {
	throw new Error(`exit ${code}`);
};
