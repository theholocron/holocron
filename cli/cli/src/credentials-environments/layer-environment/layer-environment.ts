import type { EnvironmentLayer } from "./layer-environment.type.js";

/** The layer words, in the order the docs list them. */
export const ENVIRONMENT_LAYERS: readonly EnvironmentLayer[] = ["local", "dev", "ci", "prod", "preview", "agent"];

/** Whether `value` is exactly one of the layer words (case-sensitive: `Prod` is a literal Environment name). */
export function isEnvironmentLayer(value: unknown): value is EnvironmentLayer {
	return typeof value === "string" && (ENVIRONMENT_LAYERS as readonly string[]).includes(value);
}

/**
 * The repository whose `agent` Environment every repository of an organization reads: the CLI's own. An agent is a
 * program that runs the CLI, so what it is given belongs to the CLI and not to the repository it happens to work in
 * (spec `tech-agent-secrets`, holocron#3163).
 */
export const AGENT_ENVIRONMENT_REPO = "holocron";

/**
 * The Environment a layer of a repository is kept in: `<org/repo> - <layer>`, except `agent`, which is the CLI's own,
 * `<org>/holocron - agent`, in every repository of the organization. The one place the name is built, for the
 * `credentials` providers (`environmentLayers()`), `start agent`, `doctor agent` and the config entries that name a
 * `layer`. A `slug` with no organization (no `/`) has none to take, so it keeps its own `- agent`.
 */
export function layerEnvironment(slug: string, layer: EnvironmentLayer): string {
	if (layer === "agent") {
		const slash = slug.indexOf("/");
		if (slash > 0) return `${slug.slice(0, slash)}/${AGENT_ENVIRONMENT_REPO} - agent`;
	}
	return `${slug} - ${layer}`;
}
