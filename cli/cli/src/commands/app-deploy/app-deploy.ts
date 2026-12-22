import { join } from "node:path";

import { style } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { runAppDeployGit } from "../app-deploy-git/index.js";
import { checkProjectDomain } from "../app-domain-check/index.js";
import type { AppTarget } from "../app-env/index.js";
import { type AppInstance, appInstance } from "../app-instance/index.js";
import { appMigrate } from "../app-migrate/index.js";
import { appPlan } from "../app-plan/index.js";
import { appSource } from "../app-source/index.js";
import type { AppDeployReport, RunAppDeployInput } from "./app-deploy.type.js";

/**
 * `holocron deploy <app> --env <env>`: builds the app, stages it and deploys the staged files, once for each environment
 * `--env` names (production, then preview). An app whose `deployment` option `source` is `git` is neither built nor staged:
 * the provider builds `--ref` from the linked repository (`runAppDeployGit()`; `--no-cache` skips its build cache, and
 * is refused for any other app). Production goes to the project that takes the app folder's name; preview goes
 * to the instance the app declares (`appInstance()`: a project of its own, its crons left out), or to a preview deployment
 * of the same project when it declares none. Before anything is written every project must serve its configured `domain`,
 * and an app whose `deployment` option `migrate` is set runs that command first (once per run, before any target). An app with no `deployment` provider has nothing to deploy and is
 * reported, not failed (Comlink's Worker is made by `setup notifications`; Council is installed by hand).
 *
 * @param input - The app, the environment, its loaded config and the seams tests replace.
 */
export async function runAppDeploy(input: RunAppDeployInput): Promise<AppDeployReport> {
	const { app, env } = input;
	const print = input.print ?? ((line: string) => console.log(line));
	const fail = (message: string): AppDeployReport => {
		print(`  ${style.fail(message)}`);
		return { status: "fail", message };
	};
	if (app.configError) return fail(`${app.name}: its holocron.config cannot be read: ${app.configError}`);

	const plan = appPlan(app.config);
	if (!plan.deployment) {
		const message = plan.workers
			? `${app.name}: its Worker is deployed by \`holocron setup notifications\`, which has the channel webhooks it needs; nothing to do here`
			: `${app.name}: no deployment is configured; nothing to do`;
		print(`  ${style.dim(message)}`);
		return { status: "nothing", message };
	}

	let source;
	let migrate;
	try {
		source = appSource(app.name, plan.deployment.options);
		migrate = appMigrate(app.name, plan.deployment.options);
	} catch (err) {
		return fail(errorMessage(err));
	}
	if (source === "git" && !input.ref) {
		return fail(
			`${app.name}: its \`deployment\` option \`source\` is "git", so pass --ref <commit sha or branch> to say what to deploy`
		);
	}
	if (source === "files" && input.ref) {
		return fail(`${app.name}: --ref applies only to an app whose \`deployment\` option \`source\` is "git"`);
	}
	if (source === "files" && input.noCache) {
		return fail(
			`${app.name}: --no-cache applies only to an app whose \`deployment\` option \`source\` is "git" (a "files" app is built on this machine, so there is no provider build cache to skip)`
		);
	}

	const { loaded, context, loader } = await input.load();
	const dryRun = Boolean(context.dryRun);
	print(style.header(`Holocron deploy ${app.name} → ${env.targets.join(" + ")}${dryRun ? " (dry-run)" : ""}`));

	await loader.load();
	if (!loader.has("deployment")) return fail(`${app.name}: the deployment provider did not load`);
	let instances: { target: AppTarget; instance: AppInstance }[];
	try {
		instances = env.targets.map((target) => ({
			target,
			instance: appInstance(app.name, plan.deployment!.options, target),
		}));
	} catch (err) {
		return fail(errorMessage(err));
	}
	// Every project must serve its domain before anything is written.
	for (const { instance } of instances) {
		const checked = await checkProjectDomain(loader.get("deployment"), instance.project, instance.domain);
		if (checked.status === "fail") return fail(checked.message);
		print(`  ${style.dim(checked.message)}`);
	}

	// The app's migration runs once, before anything is deployed, and a failing one deploys nothing.
	if (migrate) {
		if (!input.migrate) return fail(`${app.name}: its \`migrate\` option has no runner here`);
		const migrated = input.migrate({ migrate, dryRun, print });
		if (migrated.status === "fail") return fail(migrated.message);
		print(`  ${style.dim(migrated.message)}`);
	}

	// The provider builds the commit itself: nothing to build or stage, and `runDeploy` handles a dry run.
	if (source === "git") {
		return runAppDeployGit({
			appName: app.name,
			instances,
			ref: input.ref!,
			loaded: { loaded, context, loader },
			print,
			deploy: input.deployGit,
			...(input.noCache ? { noCache: true } : {}),
			...(input.previewKey ? { previewKey: input.previewKey } : {}),
			...(input.previewBranch ? { previewBranch: input.previewBranch } : {}),
			...(input.previewApi ? { previewApi: input.previewApi } : {}),
		});
	}

	if (dryRun) {
		const where = instances.map(({ target, instance }) => `${instance.project} (${target})`).join(" + ");
		const message = `would: build and stage ${app.path}, then deploy it to ${where}`;
		print(`  ${style.dim(`… ${message}`)}`);
		return { status: "dry-run", message };
	}

	const built = input.build(app.dir);
	if (built.status === "fail") return fail(built.message);

	// A preview instance is staged on its own, without the crons, so the two payloads never overwrite each other.
	const staged = new Map<boolean, string>();
	for (const { target, instance } of instances) {
		let dir = staged.get(instance.omitCrons);
		if (!dir) {
			const result = input.stage({
				packageDir: app.dir,
				print,
				...(instance.omitCrons ? { omitCrons: true, outDir: join(app.dir, ".vercel-deploy-no-crons") } : {}),
			});
			if (result.status === "fail" || !result.outDir) {
				return fail(`stage: ${result.message ?? "no payload was made"}`);
			}
			dir = result.outDir;
			staged.set(instance.omitCrons, dir);
		}
		const report = await input.deployFiles({
			loaded,
			context,
			projectId: instance.project,
			dir,
			...(instance.production ? { target: "production" as const } : {}),
			loader,
			print,
		});
		if (report.status === "fail") return fail(`${target}: ${report.message ?? "the deployment failed"}`);
	}
	return { status: "ok", message: `${app.name} deployed to ${env.targets.join(" + ")}` };
}
