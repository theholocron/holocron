/**
 * Container entry point (holocron#3172): Sentinel as a plain Node server, for a platform that runs a long-lived
 * process (a Dockerfile next to this file, Coolify, any host with Docker) instead of Vercel Functions. Nothing deploys
 * it today; it is here so that leaving Vercel is a build and a configuration, not a rewrite.
 *
 * It is the same thing `api/webhook.mjs` and `api/scheduled.mjs` do for Vercel, with what Vercel supplies done in
 * the process (`src/container-server/`): the handlers, the same paths (`POST /api/webhook`, `/api/scheduled`), an
 * after-response `waitUntil` that is waited for on shutdown, and `GET /healthz`. It does not call the scheduled
 * route itself: the five cron calls in `vercel.json` are made by whatever runs on a schedule (see the Sentinel docs).
 *
 * `../dist/index.mjs` is the built bundle, as in `api/`, so this runs exactly what was just built.
 *
 * Environment: `PORT` (default 3000), `HOST` (default 0.0.0.0), `SENTINEL_DRAIN_SECONDS` (default 280: how long a
 * `SIGTERM` waits for work started after a response; the platform's stop timeout must be at least this), and the
 * `SENTINEL_*`, `GITHUB_*` and `CRON_SECRET` bindings the handlers read.
 */

import { createContainerServer, shutDownContainerServer } from "../dist/index.mjs";

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "0.0.0.0";
const drainMs = Number(process.env.SENTINEL_DRAIN_SECONDS ?? 280) * 1000;

const container = createContainerServer({ env: process.env });

container.server.listen(port, host, () => {
	console.log(JSON.stringify({ msg: "sentinel container: listening", host, port }));
});

let stopping = false;

/** Stops listening, waits for the work in flight for at most `drainMs`, and exits: 0 when none was left behind. */
async function stop(signal) {
	if (stopping) return;
	stopping = true;
	console.log(JSON.stringify({ msg: "sentinel container: stopping", signal, drainSeconds: drainMs / 1000 }));
	const { drained, pending } = await shutDownContainerServer(container, drainMs);
	console.log(JSON.stringify({ msg: "sentinel container: stopped", drained, pending }));
	process.exit(drained ? 0 : 1);
}

process.on("SIGTERM", () => void stop("SIGTERM"));
process.on("SIGINT", () => void stop("SIGINT"));
