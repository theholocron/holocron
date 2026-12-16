/**
 * `verifyToken` — plugin-level export used by `holocron new token` +
 * `holocron check token`. Neon has three kinds of API key and no one call all
 * three can make, so it tries them in order and stops at the first answer:
 *
 * 1. `GET /users/me`: a personal key (subject `user @ <email>`).
 * 2. On a 404 only (what an organization or project-scoped key gets, since it
 *    has no user), `GET /projects/{projectId}` when the plugin is bound to a
 *    project: a project-scoped key reads its own project (`project @ <id>`).
 * 3. `GET /projects?limit=1`: an organization key, which needs no `org_id`
 *    because Neon reads the organization from the key (`organization @ <id>`).
 *
 * A 401 or 403 on `/users/me` is a rejected key and is reported at once. When
 * every fallback fails too, the original `/users/me` message is reported, as it
 * always was.
 */

import type { VerifyTokenResult } from "@theholocron/cli";
import { ProviderApiError } from "@theholocron/cli";
import { errorMessage } from "@theholocron/misc-utils";

import { createNeonClient } from "./rest.js";

export interface VerifyTokenOptions {
	baseUrl?: string;
	fetch?: typeof fetch;
	/** The project the plugin is bound to; lets a project-scoped key (which can read only its own project) be verified. */
	projectId?: string;
}

/** Checks a Neon API key (personal, organization or project-scoped) and reports what it belongs to, or why it was rejected. */
export async function verifyToken(token: string, opts: VerifyTokenOptions = {}): Promise<VerifyTokenResult> {
	const client = createNeonClient({ token, baseUrl: opts.baseUrl, fetch: opts.fetch });
	try {
		const me = await client.users.me();
		const subject = me?.email ?? me?.login ?? me?.name ?? me?.id ?? "unknown";
		return { ok: true, subject: `user @ ${subject}` };
	} catch (err) {
		if (!(err instanceof ProviderApiError) || err.status !== 404) {
			return { ok: false, message: errorMessage(err) };
		}
		if (opts.projectId) {
			try {
				const { project } = await client.projects.get(opts.projectId);
				const label = project?.name
					? `${project.id ?? opts.projectId} (${project.name})`
					: (project?.id ?? opts.projectId);
				return { ok: true, subject: `project @ ${label}` };
			} catch {
				// Not a project key, or not this project's: try the organization read.
			}
		}
		try {
			const { projects } = await client.projects.list({ limit: 1 });
			const org = projects?.find((p) => p.org_id)?.org_id;
			return { ok: true, subject: org ? `organization @ ${org}` : "organization key (no projects yet)" };
		} catch {
			return { ok: false, message: errorMessage(err) };
		}
	}
}
