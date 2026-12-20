import type { Deployment, DeploymentRecord } from "../../plugin/index.js";

/** How long {@link checkDomainAssigned} waits for a domain to move to the new deployment, and the clock it waits with. */
export interface DomainWaitOptions {
	/** Reads of the domain before it gives up. Default 5. */
	attempts?: number;
	/** Wait between two reads. Default 4 s. */
	intervalMs?: number;
	/** Injectable so tests never sleep. */
	sleep?: (ms: number) => Promise<void>;
}

/** Input to {@link checkDomainAssigned}. */
export interface CheckDomainAssignedInput {
	/** The app's `deployment` capability. */
	deployment: Pick<Deployment, "providerName" | "domainDeployment" | "getDeployment">;
	/** The custom domain that should serve the new deployment. */
	domain: string;
	/** The id of the deployment that is ready. */
	deploymentId: string;
	/** How long to wait for the domain to move. */
	wait?: DomainWaitOptions | undefined;
}

/** What {@link checkDomainAssigned} found. */
export interface DomainAssignment {
	/** `ok` when the domain serves the deployment, `skipped` when the provider cannot say, `fail` when it does not. */
	status: "ok" | "skipped" | "fail";
	/** Why, for the report. */
	message: string;
}

/** Input to {@link heldDomainMessage}. */
export interface HeldDomainMessageInput {
	/** The provider's name, for the sentence about its API. */
	providerName: string;
	/** The custom domain that was not assigned. */
	domain: string;
	/** The id of the deployment that is ready. */
	deploymentId: string;
	/** The id of the deployment the domain serves instead, or `null` when it serves none. */
	served: string | null;
	/** The deployment as it was read after the wait, or `undefined` when it could not be read. */
	record: Pick<DeploymentRecord, "checks" | "inspectUrl"> | undefined;
}
