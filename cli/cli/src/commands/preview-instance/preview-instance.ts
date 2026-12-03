import { ConfigError } from "@theholocron/kyber/config";

import type { PreviewInstance } from "./preview-instance.type.js";

/**
 * The preview instance an app declares in its `deployment` options (`instances: { preview: { project, domain } }`), or
 * `undefined` when it declares none (spec `tech-sentinel-preview-instance`). The one reading of the declaration, shared by
 * `deploy`, `sync` and `setup`.
 *
 * @param app - The app's name, for the message.
 * @param options - The `deployment` provider's options from the app's config.
 * @throws {ConfigError} For an `instances.preview` that is not an object with a `project` name.
 */
export function previewInstance(app: string, options: Record<string, unknown>): PreviewInstance | undefined {
	const instances = options.instances;
	const declared =
		instances && typeof instances === "object" ? (instances as Record<string, unknown>).preview : undefined;
	if (declared === undefined) return undefined;
	if (!declared || typeof declared !== "object") {
		throw new ConfigError(
			`${app}: \`deployment\` option \`instances.preview\` must be an object with a \`project\``
		);
	}
	const { project, domain } = declared as Record<string, unknown>;
	if (typeof project !== "string" || project === "") {
		throw new ConfigError(`${app}: \`instances.preview\` needs a \`project\` name`);
	}
	return { project, ...(typeof domain === "string" ? { domain } : {}) };
}
