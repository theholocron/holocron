/**
 * `holocron update github-app (--layer <layer> | --app <name>) (--suspend | --resume) [--dry-run] [--yes]` — switch a
 * Sentinel GitHub App off or on without its settings page (#3277).
 *
 * A suspended installation is sent no webhooks, so an instance nobody serves (the preview one, #3206) or a development
 * tunnel that is down fails against nothing. For each `githubApps` entry the flags pick, the App's id and key are read
 * in memory from its vault environment (`readAppCredentials()`, never printed) and every installation is suspended or
 * resumed with the App's own JWT (`setInstallationsSuspended()`, the switch `holocron dev` uses for the development
 * App). An installation already in the wanted state is not called, so a second run changes nothing.
 *
 * It names a layer or an App, never "all": the two flags that pick an instance are the only way in. It asks once
 * before it writes unless `--yes`; without a terminal that is a `NonInteractiveError`, except on `--dry-run`, which
 * lists what would change and writes nothing. Suspending the production App asks even though the others would not need
 * it more, because Sentinel then judges no pull request until it is resumed.
 */

import { confirm } from "@inquirer/prompts";
import { listAppInstallations } from "@theholocron/github-client";
import {
	type CheckRow,
	NonInteractiveError,
	printCheckRows,
	printCheckSummary,
	style,
	summariseChecks,
} from "@theholocron/kyber/ui";

import { getLogger } from "../../../observability/logger/index.js";
import { assertPluginsResolvable, PluginLoader } from "../../../plugin/index.js";
import { readAppCredentials, scrubbed } from "../../doctor-github-app/index.js";
import { setInstallationsSuspended } from "../../set-installations-suspended/index.js";
import type { RunUpdateGitHubAppInput, UpdateGitHubAppReport } from "./run-update-github-app.type.js";

/**
 * Whether an entry is the one of `layer`. `loadConfig()` has turned each `layer` into the Environment it names
 * (`<org/repo> - <layer>`, `layerEnvironment()`) and dropped it, so the layer is read from the Environment's end.
 */
const onLayer = (environment: string | undefined, layer: string): boolean =>
	environment?.endsWith(` - ${layer}`) === true;

const row = (id: string, status: CheckRow["status"], detail: string): CheckRow => ({
	id,
	title: id,
	status,
	detail,
	problems: [],
});

/** Runs `holocron update github-app`; see the file's comment. */
export async function runUpdateGitHubApp(input: RunUpdateGitHubAppInput): Promise<UpdateGitHubAppReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const dryRun = Boolean(input.context.dryRun);
	const suspended = input.action === "suspend";
	const rows: CheckRow[] = [];
	const finish = (): UpdateGitHubAppReport => {
		printCheckRows(rows, print);
		const summary = summariseChecks(rows);
		printCheckSummary(summary, print);
		const status = summary.fail > 0 ? "fail" : "ok";
		logger.info({ ...summary, status, action: input.action }, "update github-app");
		return { status, rows };
	};
	const fail = (id: string, detail: string): UpdateGitHubAppReport => {
		rows.push(row(id, "fail", detail));
		return finish();
	};
	print(style.header(`Holocron update github-app: ${input.action}${dryRun ? " (dry-run)" : ""}`));
	print("");

	if (input.layer === undefined && input.app === undefined) {
		return fail("target", "name the App to change with --layer <layer> or --app <name>; it never changes them all");
	}
	const all = input.loaded.resolved.githubApps ?? [];
	if (all.length === 0) {
		rows.push(row("github-app", "skip", "no `githubApps` are declared in holocron.config.ts"));
		return finish();
	}
	const instances = all.filter(
		(instance) =>
			(input.app === undefined || instance.name === input.app) &&
			(input.layer === undefined || onLayer(instance.environment, input.layer))
	);
	if (instances.length === 0) {
		const known = all.map((i) => `${i.name} (${i.environment})`).join(", ");
		return fail("target", `no \`githubApps\` entry matches (${known})`);
	}

	/* v8 ignore start -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	/* v8 ignore stop */
	await loader.load();
	assertPluginsResolvable(loader, "update github-app");

	/* v8 ignore next -- the real GitHub call is only used outside tests, which inject `api` */
	const list = input.api?.list ?? listAppInstallations;
	const pending: {
		name: string;
		production: boolean;
		creds: Parameters<typeof setInstallationsSuspended>[0]["creds"];
	}[] = [];
	for (const instance of instances) {
		const read = await readAppCredentials(instance, loader);
		if ("reason" in read) {
			rows.push(row(instance.name, "skip", read.reason));
			continue;
		}
		try {
			const installations = await list(read.creds);
			const toChange = installations.filter((i) => i.suspended !== suspended).length;
			if (toChange === 0) {
				rows.push(
					row(
						instance.name,
						"ok",
						`${installations.length} installation(s), already ${suspended ? "suspended" : "active"}`
					)
				);
				continue;
			}
			if (dryRun) {
				rows.push(
					row(
						instance.name,
						"skip",
						`would ${input.action} ${toChange} of ${installations.length} installation(s)`
					)
				);
				continue;
			}
			pending.push({ name: instance.name, production: onLayer(instance.environment, "prod"), creds: read.creds });
		} catch (error) {
			rows.push(
				row(instance.name, "fail", `cannot read the installations: ${scrubbed(error, [read.creds.privateKey])}`)
			);
		}
	}
	if (pending.length === 0) return finish();

	/* v8 ignore next -- the terminal is only asked outside tests, which inject `interactive` */
	const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
	if (!input.yes && !interactive) {
		throw new NonInteractiveError(
			`\`update github-app\` changes a live GitHub App; pass --yes to ${input.action} without asking, or --dry-run to preview`
		);
	}
	/* v8 ignore next -- inquirer only runs outside tests, which inject `confirm` */
	const ask = input.confirm ?? ((message: string) => confirm({ message, default: false }));
	const names = pending.map((p) => p.name).join(", ");
	const warning =
		suspended && pending.some((p) => p.production)
			? " Sentinel will judge no pull request until it is resumed."
			: "";
	if (!input.yes && !(await ask(`${suspended ? "Suspend" : "Resume"} ${names}?${warning}`))) {
		rows.push(row("confirm", "skip", "not confirmed; nothing changed"));
		return finish();
	}

	for (const item of pending) {
		try {
			const result = await setInstallationsSuspended({
				creds: item.creds,
				suspended,
				api: input.api,
			});
			rows.push(
				row(
					item.name,
					"ok",
					`${result.changed} of ${result.total} installation(s) ${suspended ? "suspended" : "resumed"}`
				)
			);
		} catch (error) {
			rows.push(row(item.name, "fail", `could not ${input.action}: ${scrubbed(error, [item.creds.privateKey])}`));
		}
	}
	return finish();
}
