import { ConfigError } from "@theholocron/kyber/config";

import { parseAppEnv } from "../../../app-env/index.js";
import { appLayer } from "../../../app-layer/index.js";
import { appPlan } from "../../../app-plan/index.js";
import type { PluginToken } from "../../../auth/index.js";
import { instanceDeclaration } from "../../../instance-declaration/index.js";
import { previewInstance } from "../../../preview-instance/index.js";
import { providerTuples } from "../../../provider-tuples/index.js";
import { deployFilter } from "../../../secrets-sync/index.js";
import type { InstanceSetup } from "../../run-new-instance/run-new-instance.type.js";
import type { InstanceSession, ReadSeamPorts } from "../instance-seam-context/instance-seam-context.type.js";

/** The names `new github-app` writes the App's credentials as; the webhook secret's is its default (`--webhook-secret-var`). */
export const APP_CREDENTIAL_NAMES = [
	"SENTINEL_GITHUB_APP_ID",
	"SENTINEL_GITHUB_APP_PRIVATE_KEY",
	"SENTINEL_WEBHOOK_SECRET",
] as const;

/** Every token the root's and the app's providers declare, once each; a plugin that cannot be read declares none. */
async function declaredTokens(session: InstanceSession, ports: ReadSeamPorts): Promise<PluginToken[]> {
	const tuples = [
		...providerTuples(session.rootLoaded.resolved.providers),
		...providerTuples(session.appLoaded.resolved.providers),
	];
	const read = ports.providerTokens(session.rootLoaded);
	const tokens: PluginToken[] = [];
	for (const provider of new Set(tuples.map((tuple) => tuple.provider))) {
		try {
			tokens.push(...(await read(provider)));
		} catch {
			// A plugin that is not installed or not built has no tokens to guide a person to; the others still do.
		}
	}
	return tokens;
}

/**
 * Reads everything `holocron new instance` needs to know about an app's preview instance: its project and domain, where
 * each of its secrets comes from, the filter that says which names it may hold, the Environments it reads and writes, the
 * GitHub App it uses and the tokens the plugins declare. Reads only; names and declarations, never a value.
 *
 * @param input.app - The app's folder name.
 * @param input.target - The `--env` of the run; only `preview` is an instance.
 * @param input.session - The app's and the root's configs, opened.
 * @throws {ConfigError} For a target that is not `preview`, an app with no deployment provider or no preview instance, or
 * no `repo.secrets.deploy` entry for the instance's Environment (its secrets cannot be classified without one).
 */
export async function loadInstance(input: {
	app: string;
	target: string;
	session: InstanceSession;
	ports: ReadSeamPorts;
}): Promise<InstanceSetup> {
	const { app, target, session, ports } = input;
	const { targets } = parseAppEnv(target);
	if (targets[0] !== "preview") {
		throw new ConfigError(
			`\`new instance\` makes the preview instance (--env preview); production is the app itself, made by \`setup\``
		);
	}
	const layer = appLayer("preview");
	const resolved = session.appLoaded.resolved;
	const deployment = appPlan(resolved).deployment;
	if (!deployment) throw new ConfigError(`${app} declares no \`deployment\` provider, so it has no instance to make`);
	const options = deployment.options as Record<string, unknown>;
	const instance = previewInstance(app, options);
	const declaration = instanceDeclaration(app, options);
	if (!instance || !declaration) {
		throw new ConfigError(
			`${app} declares no preview instance (\`instances.preview\` in its \`deployment\` options)`
		);
	}
	const repoRoot = session.appContext.repoRoot;
	const environment = await ports.resolveEnvironment(layer, repoRoot);
	const copyEnvironment = await ports.resolveEnvironment("prod", repoRoot);
	const filter = deployFilter(resolved.repo?.secrets?.deploy, environment);
	if (!filter) {
		throw new ConfigError(
			`${app}: \`repo.secrets.deploy\` has no entry for ${environment}, so the instance's secrets cannot be classified`
		);
	}
	const entry = session.rootLoaded.resolved.githubApps?.find((candidate) => candidate.environment === environment);
	return {
		app,
		target,
		layer,
		project: instance.project,
		...(instance.domain ? { domain: instance.domain } : {}),
		environment,
		copyEnvironment,
		declaration,
		filter,
		appNames: entry ? [...APP_CREDENTIAL_NAMES] : [],
		...(entry ? { appInstance: entry.name } : {}),
		tokens: await declaredTokens(session, ports),
	};
}
