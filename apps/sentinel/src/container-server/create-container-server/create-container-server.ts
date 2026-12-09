import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { handleScheduledRequest } from "../../actions/scheduled-dispatch/index.js";
import { handleWebhookRequest } from "../../handler/index.js";
import { sendWebResponse } from "../send-web-response/index.js";
import { BODY_TOO_LARGE, MAX_BODY_BYTES, toWebRequest } from "../to-web-request/index.js";
import { createWorkTracker } from "../track-work/index.js";
import type { ContainerServer, ContainerServerOptions } from "./create-container-server.type.js";

/** The paths Vercel serves Sentinel on, kept so the GitHub App's webhook URL and the cron calls do not change. */
const WEBHOOK_PATH = "/api/webhook";
const SCHEDULED_PATH = "/api/scheduled";
const HEALTH_PATH = "/healthz";

function plain(res: ServerResponse, status: number, text: string): void {
	res.writeHead(status, { "content-type": "text/plain; charset=utf-8" });
	res.end(text);
}

/**
 * Sentinel as a plain Node HTTP server, for a container (holocron#3172): the same handlers Vercel calls, on the same
 * paths, with what Vercel supplies around them done in the process.
 *
 * - `POST /api/webhook` is `handleWebhookRequest()` with a `waitUntil` that keeps count of the work after `202`, so a
 *   shutdown can wait for it ({@link shutDownContainerServer}).
 * - `/api/scheduled?task=<id>` is `handleScheduledRequest()`. Nothing here calls it on a schedule: whatever runs the
 *   five calls in `vercel.json` does, with `Authorization: Bearer <CRON_SECRET>`.
 * - `GET /healthz` answers `200 ok` for a platform's health check, and reads nothing.
 *
 * The handlers decide their own methods and authorization, so a wrong method or a bad signature is answered as on
 * Vercel. Anything else is `404`; an unreadable `Host` is `400`; a body over the limit is `413`; an exception that
 * escapes a handler is `500` with no detail in the answer and the reason in the log.
 *
 * @param options - The bindings, and optionally other handlers, a logger and the body limit.
 * @returns The server, not yet listening, and the tracker of its after-response work.
 */
export function createContainerServer(options: ContainerServerOptions): ContainerServer {
	const webhook = options.webhook ?? handleWebhookRequest;
	const scheduled = options.scheduled ?? handleScheduledRequest;
	const logger = options.logger ?? console;
	const maxBodyBytes = options.maxBodyBytes ?? MAX_BODY_BYTES;
	const work = createWorkTracker((error) => {
		logger.error("container server: work after the response failed", { err: errorText(error) });
	});

	async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
		const path = (req.url ?? "/").split("?")[0];

		if (path === HEALTH_PATH) {
			if (req.method === "GET" || req.method === "HEAD") return plain(res, 200, "ok");
			res.setHeader("allow", "GET, HEAD");
			return plain(res, 405, "Method Not Allowed");
		}
		if (path !== WEBHOOK_PATH && path !== SCHEDULED_PATH) return plain(res, 404, "Not Found");

		let request: Request | typeof BODY_TOO_LARGE;
		try {
			request = await toWebRequest(req, maxBodyBytes);
		} catch {
			return plain(res, 400, "Bad Request");
		}
		if (request === BODY_TOO_LARGE) return plain(res, 413, "Payload Too Large");

		const response =
			path === WEBHOOK_PATH
				? await webhook(request, options.env, { waitUntil: work.waitUntil })
				: await scheduled(request, options.env);
		await sendWebResponse(res, response);
	}

	const server = createServer((req, res) => {
		handle(req, res).catch((error: unknown) => {
			logger.error("container server: a handler threw", { path: req.url, err: errorText(error) });
			if (!res.headersSent) plain(res, 500, "Internal Server Error");
			else res.end();
		});
	});

	return { server, work };
}

function errorText(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
