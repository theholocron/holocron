import type { EnsureInstanceProjectInput } from "../ensure-project-domain/index.js";
import { ensureProjectDomain } from "../ensure-project-domain/index.js";
import { runStep } from "../run-step/index.js";

/**
 * Makes an app's preview instance: its project, with no framework preset, and the domain it serves (spec
 * `tech-sentinel-preview-instance`). An instance is a bare function, never an app, so a preset would make Vercel's build
 * reject it ("No Next.js version detected"). Idempotent: an existing project or domain is left as it is. `holocron setup`
 * runs it beside the app's own project, and `holocron new instance` runs it alone, without the rest of `setup`
 * (`tech-new-instance-command`).
 */
export async function ensureInstanceProject(input: EnsureInstanceProjectInput): Promise<void> {
	const { deploy, instance, dryRun, report } = input;
	report(
		await runStep("deployment", `ensureProject ${instance.project}`, dryRun, async () => {
			await deploy.ensureProject({ name: instance.project, framework: null });
		})
	);
	if (instance.domain) {
		await ensureProjectDomain({
			deploy,
			dns: input.dns,
			project: instance.project,
			hostname: instance.domain,
			dryRun,
			report,
		});
	}
}
