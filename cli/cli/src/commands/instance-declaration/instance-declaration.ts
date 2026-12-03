import { ConfigError } from "@theholocron/kyber/config";

import { generatedSecret } from "../generated-secrets/index.js";
import type { InstanceDeclaration } from "./instance-declaration.type.js";

/** A list of names: every one a non-empty string, none twice. */
function namesOf(app: string, path: string, value: unknown): string[] {
	if (value === undefined) return [];
	if (!Array.isArray(value) || value.some((name) => typeof name !== "string" || name === "")) {
		throw new ConfigError(`${app}: \`${path}\` must be a list of names`);
	}
	const names = value as string[];
	const repeated = names.find((name, index) => names.indexOf(name) !== index);
	if (repeated !== undefined) throw new ConfigError(`${app}: \`${path}\` lists ${repeated} twice`);
	return names;
}

/** An object of name to string. */
function constantsOf(app: string, path: string, value: unknown): Record<string, string> {
	if (value === undefined) return {};
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new ConfigError(`${app}: \`${path}\` must be an object of names to values`);
	}
	const entries = Object.entries(value);
	const bad = entries.find(([name, constant]) => name === "" || typeof constant !== "string");
	if (bad) throw new ConfigError(`${app}: \`${path}\` must give ${bad[0] || "every name"} a string value`);
	return Object.fromEntries(entries as [string, string][]);
}

/**
 * What the app's preview instance says about where its secrets come from: `generate` (names the CLI makes up), `values`
 * (non-secret constants) and `copy` (names read from the `prod` Environment), each in the `deployment` options'
 * `instances.preview` next to its `project` and `domain` (spec `tech-new-instance-command`). `undefined` when the app
 * declares no preview instance; `previewInstance()` is the one that judges the instance itself, so a malformed one is
 * not this function's to report.
 *
 * @param app - The app's name, for the message.
 * @param options - The `deployment` provider's options from the app's config.
 * @throws {ConfigError} For a list or object of the wrong shape, a name listed twice, or a `generate` name the CLI does
 * not make (a token a vendor issues cannot be made up).
 */
export function instanceDeclaration(app: string, options: Record<string, unknown>): InstanceDeclaration | undefined {
	const instances = options.instances;
	const declared =
		instances && typeof instances === "object" ? (instances as Record<string, unknown>).preview : undefined;
	if (!declared || typeof declared !== "object") return undefined;
	const entry = declared as Record<string, unknown>;
	const generate = namesOf(app, "instances.preview.generate", entry.generate);
	const unknown = generate.find((name) => !generatedSecret(name));
	if (unknown !== undefined) {
		throw new ConfigError(
			`${app}: \`instances.preview.generate\` names ${unknown}, which the CLI does not make up: a token a vendor issues is made by a person`
		);
	}
	return {
		generate,
		values: constantsOf(app, "instances.preview.values", entry.values),
		copy: namesOf(app, "instances.preview.copy", entry.copy),
	};
}
