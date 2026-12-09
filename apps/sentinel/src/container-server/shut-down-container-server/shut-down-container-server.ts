import type { ContainerServer } from "../create-container-server/index.js";
import type { DrainResult } from "../track-work/index.js";

/**
 * Stops a container server for a deploy or a restart without losing what is running. On Vercel a function that has
 * answered is kept alive until its `waitUntil` work ends; a process that exits on `SIGTERM` is not, and a delivery
 * answered `202` is never sent again, so its work would be lost. This stops listening, lets requests in flight finish,
 * waits for the work started after a response, and only then closes what is left.
 *
 * @param container - The server and its work tracker.
 * @param drainMs - The longest to wait for the work. The platform's stop timeout has to be at least this, or it
 * kills the process first.
 * @returns Whether every piece of work finished, and how many did not.
 */
export async function shutDownContainerServer(container: ContainerServer, drainMs: number): Promise<DrainResult> {
	container.server.close();
	container.server.closeIdleConnections();
	const result = await container.work.drain(drainMs);
	container.server.closeAllConnections();
	return result;
}
