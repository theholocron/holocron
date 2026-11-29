import type { CheckRow } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import type { InstanceSetup } from "../../run-new-instance/run-new-instance.type.js";
import type { InstanceSession, ReadSeamPorts } from "../instance-seam-context/instance-seam-context.type.js";

/** Runs one read-back and keeps its rows; a throw (the helpers catch their own, a port may not) is a failing row. */
async function settled(id: string, title: string, run: () => Promise<CheckRow | CheckRow[]>): Promise<CheckRow[]> {
	try {
		return [await run()].flat();
	} catch (err) {
		return [{ id, title, status: "fail", detail: `could not run: ${errorMessage(err)}`, problems: [] }];
	}
}

/**
 * The three read-backs of `holocron new instance` after the deploy, as rows: the webhook answers a GET with 405, `doctor
 * github-app` for the instance's own App, and what `doctor secrets` says the deployment receives. The App is judged over
 * the repository root's config (which declares `githubApps`) and the secrets over the app's (which declares
 * `repo.secrets.deploy`). With no domain or no App declared the row says so and is skipped. Reads only; names and
 * statuses, never a value.
 */
export async function readInstanceBack(input: {
	setup: InstanceSetup;
	session: InstanceSession;
	ports: ReadSeamPorts;
}): Promise<CheckRow[]> {
	const { setup, session, ports } = input;
	const { domain, appInstance } = setup;
	const webhook = domain
		? settled("instance:webhook", "the webhook answers a GET with 405", () => ports.webhookRow({ domain }))
		: Promise.resolve<CheckRow[]>([
				{
					id: "instance:webhook",
					title: "the webhook answers a GET with 405",
					status: "skip",
					detail: "the instance declares no domain, so there is no address to ask",
					problems: [],
				},
			]);
	const app = appInstance
		? settled("instance:github-app", "the GitHub App matches its manifest", () =>
				ports.instanceAppRows({
					loaded: session.rootLoaded,
					context: session.rootContext,
					loader: session.rootLoader,
					instanceName: appInstance,
				})
			)
		: Promise.resolve<CheckRow[]>([
				{
					id: "instance:github-app",
					title: "the GitHub App matches its manifest",
					status: "skip",
					detail: `\`githubApps\` has no entry for ${setup.environment}`,
					problems: [],
				},
			]);
	const secrets = settled("instance:secrets", "the deployment receives its keys", () =>
		ports.instanceSecretsRow({
			loaded: session.appLoaded,
			context: session.appContext,
			loader: session.appLoader,
			environment: setup.environment,
		})
	);
	return (await Promise.all([webhook, app, secrets])).flat();
}
