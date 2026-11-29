import { errorMessage } from "@theholocron/misc-utils";

import { loadConfig } from "../../../config/index.js";
import { runGithubAppCreate } from "../../github-app-create/index.js";
import { resolveApp } from "../../resolve-app/index.js";
import { resolveOrg } from "../../resolve-org/index.js";
import { githubAppName } from "../github-app-name/github-app-name.js";
import type { InstanceAppOutcome, InstanceEntry, InstanceSetup } from "../run-new-instance/run-new-instance.type.js";
import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import type { CreateAppSeamDeps } from "./create-app-seam.type.js";

const REAL: CreateAppSeamDeps = {
	resolveApp,
	loadConfig,
	runGithubAppCreate,
	interactive: () => process.stdin.isTTY === true,
};

/** The variable the webhook secret is written as: the instance's own name for it, else the default `new github-app` uses. */
const DEFAULT_WEBHOOK_SECRET_VAR = "SENTINEL_WEBHOOK_SECRET";

/**
 * Makes the instance's GitHub App from its `githubApps` entry's manifest and hands its credentials to `collect` instead
 * of a file of their own, so they join the one import file (spec `tech-new-instance-command` step 4). The entry is read
 * from the repository's root config, where `githubApps` lives, and the webhook goes to the instance's own domain. Never
 * throws; the App's credentials are never printed or returned.
 */
export async function createAppSeam(
	context: InstanceSeamContext,
	setup: InstanceSetup,
	collect: (entries: InstanceEntry[]) => void,
	deps: Partial<CreateAppSeamDeps> = {}
): Promise<InstanceAppOutcome> {
	const real = { ...REAL, ...deps };
	const fail = (message: string): InstanceAppOutcome => ({ status: "fail", message });
	try {
		if (!setup.appInstance) return fail("the layer has no `githubApps` entry, so there is no App to make");
		if (!setup.domain) return fail("the instance names no domain, so its App has no webhook address");
		const { repoRoot } = await real.resolveApp(setup.app, context.cwd);
		const loaded = await real.loadConfig(repoRoot);
		const entry = loaded.resolved.githubApps?.find((candidate) => candidate.name === setup.appInstance);
		if (!entry) return fail(`the root config has no \`githubApps\` entry named "${setup.appInstance}"`);
		const org = resolveOrg(context.org ? { org: context.org } : {}, loaded.resolved);
		const report = await real.runGithubAppCreate({
			dir: repoRoot,
			manifest: entry.manifest,
			name: githubAppName(org, entry.name),
			webhookUrl: `https://${setup.domain}/api/webhook`,
			...(org ? { org } : {}),
			webhookSecretVar:
				setup.appNames.find((name) => name.endsWith("WEBHOOK_SECRET")) ?? DEFAULT_WEBHOOK_SECRET_VAR,
			collect,
			print: context.print,
			interactive: real.interactive(),
		});
		if (report.status !== "ok") return fail("the App was not made: see the lines above for why");
		return {
			status: "ok",
			...(report.slug ? { installUrl: `https://github.com/apps/${report.slug}/installations/new` } : {}),
		};
	} catch (err) {
		return fail(errorMessage(err));
	}
}
