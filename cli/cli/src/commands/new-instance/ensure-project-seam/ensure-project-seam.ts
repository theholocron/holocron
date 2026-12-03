import { describeProviderError } from "../../setup/describe-provider-error/index.js";
import { ensureInstanceProject } from "../../setup/ensure-instance-project/index.js";
import type { SetupStepResult } from "../../setup/run-step/index.js";
import { loadAppSeam } from "../load-app-seam/load-app-seam.js";
import type { InstanceSetup } from "../run-new-instance/run-new-instance.type.js";
import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import type { EnsureProjectSeamDeps } from "./ensure-project-seam.type.js";

const REAL: EnsureProjectSeamDeps = { loadApp: loadAppSeam, ensureInstanceProject };

/**
 * Makes the instance's project and the domain it serves, the way `setup` does and without the rest of `setup`
 * (`ensureInstanceProject()`, spec `tech-new-instance-command` step 2). The app's own config supplies the `deployment`
 * provider and, when one is configured, the `dns` provider that makes the domain's record. Never throws: a project that
 * cannot be made is a failing step, after the steps that did run.
 */
export async function ensureProjectSeam(
	context: InstanceSeamContext,
	setup: InstanceSetup,
	dryRun: boolean,
	deps: Partial<EnsureProjectSeamDeps> = {}
): Promise<SetupStepResult[]> {
	const real = { ...REAL, ...deps };
	const steps: SetupStepResult[] = [];
	const failure = (message: string): SetupStepResult => ({
		capability: "deployment",
		step: `ensureProject ${setup.project}`,
		status: "fail",
		message,
	});
	try {
		const { loader } = await real.loadApp(context, setup.app);
		if (!loader.has("deployment")) return [failure("the app configures no `deployment` provider")];
		const deploy = loader.get("deployment");
		await real.ensureInstanceProject({
			deploy,
			dns: () => (loader.has("dns") ? loader.get("dns") : undefined),
			instance: { project: setup.project, ...(setup.domain ? { domain: setup.domain } : {}) },
			dryRun,
			report: (step) => {
				steps.push(step);
			},
		});
		return steps;
	} catch (err) {
		return [...steps, failure(describeProviderError(err))];
	}
}
