// The Adapters factory. Each getter builds one adapter lazily and validates the environment variables that adapter
// needs when it is called, so a command only needs the variables it uses. The keys are the ones in `.env.example`.

import { HttpRegistryProvider } from "./adapters/http-registry";
import { MissingConfigError } from "./domain/errors";
import type { RegistryProvider } from "./domain/registry";

export interface Adapters {
	/** Throws MissingConfigError when `EXAMPLE_API_TOKEN` is not set. */
	registry(): RegistryProvider;
}

export function createAdapters(env: NodeJS.ProcessEnv = process.env): Adapters {
	return {
		registry: () => {
			const token = env["EXAMPLE_API_TOKEN"];
			if (!token) throw new MissingConfigError("EXAMPLE_API_TOKEN", "registry");
			return new HttpRegistryProvider({ token, baseUrl: env["EXAMPLE_API_URL"] || undefined });
		},
	};
}
