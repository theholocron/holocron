import { ConfigError } from "@theholocron/kyber/config";

import type { AppTarget } from "../app-env/index.js";
import { previewInstance } from "../preview-instance/index.js";
import type { AppInstance } from "./app-instance.type.js";

/**
 * The project, domain and deployment target an app's `--env` target goes to. `production` is the project named by the
 * `project` option, else the one named like the app, as its production target. `preview` is the instance the app declares in its `deployment` options
 * (`instances: { preview: { project, domain } }`): a project of its own, deployed as that project's production target. An
 * app that declares no preview instance keeps the earlier meaning: a Vercel preview deployment of its one project.
 *
 * Only one instance runs the app's `crons` (the `crons` option, `"production"` by default): the payload of the other
 * leaves them out of `vercel.json`. A cron dispatches through the App installed on the repository, so the instance whose
 * App holds the installation has to be the one that runs them (spec `tech-sentinel-preview-instance`).
 *
 * @param app - The app folder's name.
 * @param options - The `deployment` provider's options from the app's config.
 * @param target - The target `--env` named.
 * @throws {ConfigError} For a `project` that is not a non-empty string, an `instances.preview` that is not an object with a
 * `project` name, a `crons` that is neither `"production"` nor `"preview"`, or `crons: "preview"` with no preview instance
 * declared.
 */
export function appInstance(app: string, options: Record<string, unknown>, target: AppTarget): AppInstance {
	const domain = typeof options.domain === "string" ? { domain: options.domain } : {};
	const named = options.project;
	if (named !== undefined && (typeof named !== "string" || named === "")) {
		throw new ConfigError(`${app}: \`deployment\` option \`project\` must be a non-empty project name`);
	}
	const project = named ?? app;
	const declared = previewInstance(app, options);
	const owner = options.crons ?? "production";
	if (owner !== "production" && owner !== "preview") {
		throw new ConfigError(
			`${app}: \`deployment\` option \`crons\` is "production" or "preview", got ${JSON.stringify(owner)}`
		);
	}
	if (owner === "preview" && !declared) {
		throw new ConfigError(`${app}: \`crons: "preview"\` needs \`instances.preview\`, which it does not declare`);
	}
	// Without an instance the preview target is a preview deployment of the one project, whose crons are not run anyway.
	const omitCrons = declared !== undefined && owner !== target;
	if (target === "production") return { project, ...domain, production: true, omitCrons };
	if (!declared) return { project, ...domain, production: false, omitCrons: false };
	return { ...declared, production: true, omitCrons };
}
