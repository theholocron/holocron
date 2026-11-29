import type { CheckRow } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { runDoctorGitHubApp } from "../../doctor-github-app/index.js";
import type { InstanceAppRowsInput } from "./instance-app-rows.type.js";

/**
 * The second read-back of `holocron new instance`: `doctor github-app` for the instance's own App, as rows. It runs the
 * doctor's own function over the config narrowed to that one `githubApps` entry, with nothing printed, so the App is
 * judged by the comparison every other run uses (reachable, events, permissions, installations, deliveries). The
 * credentials are read in memory by the doctor and never leave it.
 */
export async function instanceAppRows(input: InstanceAppRowsInput): Promise<CheckRow[]> {
	const { loaded, instanceName } = input;
	const instance = loaded.resolved.githubApps?.find((app) => app.name === instanceName);
	if (!instance) {
		return [
			{
				id: "instance:github-app",
				title: "the GitHub App matches its manifest",
				status: "skip",
				detail: `\`githubApps\` has no entry named ${instanceName}`,
				problems: [],
			},
		];
	}
	try {
		const report = await runDoctorGitHubApp({
			loaded: { ...loaded, resolved: { ...loaded.resolved, githubApps: [instance] } },
			context: input.context,
			print: () => undefined,
			...(input.loader ? { loader: input.loader } : {}),
			...(input.readManifest ? { readManifest: input.readManifest } : {}),
			...(input.api ? { api: input.api } : {}),
			...(input.now ? { now: input.now } : {}),
		});
		return report.rows;
	} catch (err) {
		return [
			{
				id: "instance:github-app",
				title: "the GitHub App matches its manifest",
				status: "fail",
				detail: `doctor github-app could not run: ${errorMessage(err)}`,
				problems: [],
			},
		];
	}
}
