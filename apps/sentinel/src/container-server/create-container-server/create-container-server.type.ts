import type { Server } from "node:http";

import type { handleScheduledRequest } from "../../actions/scheduled-dispatch/index.js";
import type { handleWebhookRequest } from "../../handler/index.js";
import type { WorkTracker } from "../track-work/index.js";

/** Where the server writes what went wrong. A subset of a logger, so a test or a real one fits. */
export interface ContainerLogger {
	error(message: string, meta?: unknown): void;
}

/** What {@link createContainerServer} needs from outside. */
export interface ContainerServerOptions {
	/** The bindings both handlers read (`process.env` in the entry). */
	env: Parameters<typeof handleWebhookRequest>[1] & Parameters<typeof handleScheduledRequest>[1];
	/** The webhook handler. Sentinel's own by default; a test supplies a fake. */
	webhook?: typeof handleWebhookRequest;
	/** The scheduled-task handler. Sentinel's own by default. */
	scheduled?: typeof handleScheduledRequest;
	/** Where an unexpected failure is written. `console` by default. */
	logger?: ContainerLogger;
	/** The largest request body read, in bytes. 26 MB by default (GitHub caps a payload at 25 MB). */
	maxBodyBytes?: number;
}

/** A server that is made but not listening, and the work it has started. */
export interface ContainerServer {
	/** Node's server. The caller says where it listens. */
	server: Server;
	/** The work started after a response, which `shutDownContainerServer()` waits for. */
	work: WorkTracker;
}
