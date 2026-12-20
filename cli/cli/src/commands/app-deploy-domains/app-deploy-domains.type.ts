import type { Deployment } from "../../plugin/index.js";
import type { DomainWaitOptions } from "../app-domain-assigned/index.js";
import type { AppTarget } from "../app-env/index.js";

/** Input to {@link checkDeployedDomains}. */
export interface CheckDeployedDomainsInput {
	/** The app's `deployment` capability. */
	deployment: Pick<Deployment, "providerName" | "domainDeployment" | "getDeployment" | "branchDomains">;
	/** The target the deployment was made for: only `production` has its custom domain checked as a failure. */
	target: AppTarget;
	/** The custom domain the app's `deployment` option `domain` declares for the project, when it declares one. */
	domain: string | undefined;
	/**
	 * The git branch the preview was labelled with, so the app's `branchDomains` assigned to it should serve it; left out
	 * for a deployment that was not labelled.
	 */
	branch: string | undefined;
	/** The id of the deployment that is ready. */
	deploymentId: string;
	print: (line: string) => void;
	/** How long to wait for a domain to move. */
	wait?: DomainWaitOptions | undefined;
}
