import { ConfigError } from "@theholocron/kyber/config";

import type { ResolvedHolocronConfig } from "../../../../config/index.js";
import type { RuntimeContext } from "../../../../plugin/index.js";
import { resolveOrg } from "../../../resolve-org/index.js";
import type {
	InstanceSeamContext,
	InstanceSession,
	ReadSeamPorts,
} from "../instance-seam-context/instance-seam-context.type.js";

/** The runtime context of one config: where it lives, the dry run, the tokens and the org it resolves to. */
function contextFor(repoRoot: string, base: InstanceSeamContext, resolved: ResolvedHolocronConfig): RuntimeContext {
	const org = resolveOrg({ org: base.org }, resolved);
	return { repoRoot, dryRun: base.dryRun, ...base.tokens, ...(org === undefined ? {} : { org }) };
}

/**
 * Opens the two configs a `new instance` run reads: the app's own (its `deployment` options, the deploy filter, the
 * vault) and the repository root's (`githubApps`, and the plugins whose tokens a person makes), each with its runtime
 * context and a loaded plugin loader. Nothing is written.
 *
 * @param app - The app's folder name.
 * @param context - The run's context.
 * @param ports - What touches the file system and the plugins.
 * @throws {ConfigError} When no app has that name, or the app has no `holocron.config` of its own.
 */
export async function openInstanceSession(
	app: string,
	context: InstanceSeamContext,
	ports: ReadSeamPorts
): Promise<InstanceSession> {
	const lookup = await ports.resolveApp(app, context.cwd);
	if (!lookup.app) {
		const names = lookup.names.length ? lookup.names.join(", ") : "none found";
		throw new ConfigError(`no app named "${app}" in this workspace (apps: ${names})`);
	}
	if (!lookup.app.config) {
		const why = lookup.app.configError ? `: ${lookup.app.configError}` : "";
		throw new ConfigError(`${app} has no holocron.config of its own${why}`);
	}
	const appLoaded = await ports.loadConfig(lookup.app.dir);
	const rootLoaded = await ports.loadConfig(lookup.repoRoot);
	ports.applyResolvedConfig({ org: context.org }, appLoaded.resolved);
	const appContext = contextFor(lookup.app.dir, context, appLoaded.resolved);
	const rootContext = contextFor(lookup.repoRoot, context, rootLoaded.resolved);
	const appLoader = ports.makeLoader(appLoaded.resolved, appContext);
	const rootLoader = ports.makeLoader(rootLoaded.resolved, rootContext);
	await appLoader.load();
	await rootLoader.load();
	return { app, appLoaded, appContext, appLoader, rootLoaded, rootContext, rootLoader };
}
