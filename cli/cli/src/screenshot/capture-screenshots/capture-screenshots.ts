import { errorMessage } from "@theholocron/misc-utils";

import type { ScreenshotJob } from "../screenshot-jobs/index.js";
import type { CaptureResult, CaptureScreenshotsInput, ScreenshotSession } from "./capture-screenshots.type.js";

/** How long a signed-in page may take to leave the sign-in path. */
const SIGN_IN_TIMEOUT_MS = 20_000;

const fail = (job: ScreenshotJob, message: string): CaptureResult => ({ job, status: "fail", message });

/**
 * Sign the session in as the app's test user: make a one-time ticket through the `auth` capability, open the app's
 * sign-in page with it and wait for the page to leave. The ticket is revoked afterwards whatever happened. It is a
 * credential, so no message here ever carries it.
 *
 * @returns `undefined` when signed in, else why not.
 */
async function signIn(
	session: ScreenshotSession,
	job: ScreenshotJob,
	input: CaptureScreenshotsInput
): Promise<string | undefined> {
	const auth = input.auth;
	if (!auth?.createSignInToken) {
		return "a page signs in, but no `auth` provider that makes a sign-in ticket is configured";
	}
	if (!job.user) return `the app "${job.app}" names no test user (\`screenshots.apps.${job.app}.user\`)`;
	const ticket = await auth.createSignInToken({ userId: job.user, expiresInSeconds: 120 });
	try {
		await session.goto(`${job.baseUrl}${job.signInPath}?${ticket.queryParam}=${encodeURIComponent(ticket.token)}`);
		const left = await session.waitForPathChange(job.signInPath, input.signInTimeoutMs ?? SIGN_IN_TIMEOUT_MS);
		return left
			? undefined
			: `the sign-in page did not accept the ${auth.providerName} ticket within the time allowed`;
	} finally {
		if (auth.revokeSignInToken) await auth.revokeSignInToken(ticket.id).catch(() => undefined);
	}
}

/**
 * Capture each job's page. One browser session per app (so a sign-in is made once and the rest of the app's pages reuse
 * it), pages in the order given. A page that fails is a `fail` result and never stops the others; a session that cannot
 * sign in fails the app's signed-in pages and still captures its public ones.
 *
 * @param input - The jobs, the browser and, for a signed-in page, the `auth` provider.
 * @returns One result per job, in job order.
 */
export async function captureScreenshots(input: CaptureScreenshotsInput): Promise<CaptureResult[]> {
	const results = new Map<ScreenshotJob, CaptureResult>();
	const apps = [...new Set(input.jobs.map((job) => job.app))];
	for (const app of apps) {
		const jobs = input.jobs.filter((job) => job.app === app);
		const session = await input.driver.open(jobs[0].viewport);
		try {
			let signInError: string | undefined;
			let signedIn = false;
			for (const job of jobs) {
				try {
					if (job.auth && !signedIn && signInError === undefined) {
						// Once a sign-in has failed the app's other signed-in pages fail with the same reason, not a new ticket each.
						signInError = await signIn(session, job, input).catch((err: unknown) => errorMessage(err));
						signedIn = signInError === undefined;
					}
					if (job.auth && !signedIn) {
						results.set(job, fail(job, signInError ?? "not signed in"));
						continue;
					}
					await session.goto(job.url);
					const redacted = await session.redactedCount();
					if (job.redacts && redacted === 0) {
						results.set(
							job,
							fail(job, 'the page shows personal data but no element is marked data-redacted="true"')
						);
						continue;
					}
					results.set(job, { job, status: "ok", png: await session.screenshot(), redacted });
				} catch (err) {
					results.set(job, fail(job, errorMessage(err)));
				}
			}
		} finally {
			await session.close();
		}
	}
	return input.jobs.map((job) => results.get(job) ?? fail(job, "not captured"));
}
