import type { Deployment, Dns } from "../../../plugin/index.js";
import type { SetupStepResult } from "../run-step/index.js";

/** What {@link ensureProjectDomain} needs: the deployment provider, a project, the domain it serves and where the steps go. */
export interface EnsureProjectDomainInput {
	/** The loaded `deployment` provider. */
	deploy: Deployment;
	/** The loaded `dns` provider, asked for only when the deployment provider hands back a record to make; `undefined` when none is configured. */
	dns: () => Dns | undefined;
	/** The deployment project the domain is attached to. */
	project: string;
	/** The domain the project serves. */
	hostname: string;
	/** The git branch whose latest preview the host serves; without it the host serves production. */
	gitBranch?: string;
	/** Read and report only: a step is a `dry-run` row and nothing is written. */
	dryRun: boolean;
	/** Called with each step as soon as it has run, so the caller can print it and keep it in its report. */
	report: (step: SetupStepResult) => void;
}

/** What {@link ensureInstanceProject} needs: the instance's project and domain, and the providers that make them. */
export interface EnsureInstanceProjectInput extends Pick<
	EnsureProjectDomainInput,
	"deploy" | "dns" | "dryRun" | "report"
> {
	/** The project an app's `instances.preview` names, and the domain it serves when it names one. */
	instance: { project: string; domain?: string };
}
