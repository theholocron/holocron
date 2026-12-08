import { errorMessage } from "@theholocron/misc-utils";

import { requestHeaders } from "./request-headers.js";
import type { TokenProbeContext } from "./token.type.js";
import type { WriteOutcome } from "./write-check.type.js";

/** Readers listed per page; a secret with more is not re-set, because a PUT of a partial list would drop the rest. */
const PAGE = 100;

/**
 * The one safe write the probe knows: re-set the readers of one organization secret to the list it already has
 * (`PUT /orgs/{org}/actions/secrets/{name}/repositories` with the current `selected_repository_ids`, which GitHub
 * answers 204 and changes nothing). It needs Organization secrets: write, so a token with read alone is refused.
 * It picks the first secret whose visibility is `selected`; with none, or with more readers than one page lists, it
 * writes nothing and says why.
 */
export async function checkOrgSecretWrite(ctx: TokenProbeContext, token: string, org: string): Promise<WriteOutcome> {
	const headers = requestHeaders(token);
	const base = `${ctx.baseUrl}/orgs/${org}/actions/secrets`;
	try {
		const list = await ctx.fetch(`${base}?per_page=${PAGE}`, { headers });
		if (!list.ok) return { kind: "error", detail: `listing secrets: ${list.status}` };
		const { secrets = [] } = (await list.json()) as { secrets?: Array<{ name: string; visibility?: string }> };
		const secret = secrets.find((s) => s.visibility === "selected");
		if (!secret) return { kind: "unchecked", detail: "no organization secret has selected readers to re-set" };

		const readers = await ctx.fetch(`${base}/${secret.name}/repositories?per_page=${PAGE}`, { headers });
		if (!readers.ok) return { kind: "error", detail: `listing the readers of ${secret.name}: ${readers.status}` };
		const body = (await readers.json()) as { total_count?: number; repositories?: Array<{ id: number }> };
		const ids = (body.repositories ?? []).map((r) => r.id);
		if ((body.total_count ?? ids.length) > ids.length) {
			return {
				kind: "unchecked",
				detail: `${secret.name} has more than ${PAGE} readers, which one write cannot restate`,
			};
		}

		const put = await ctx.fetch(`${base}/${secret.name}/repositories`, {
			method: "PUT",
			headers: { ...headers, "content-type": "application/json" },
			body: JSON.stringify({ selected_repository_ids: ids }),
		});
		if (put.status === 204) {
			return { kind: "proved", detail: `re-set the ${ids.length} readers of ${secret.name}, no change (204)` };
		}
		if (put.status === 403 || put.status === 404) {
			return {
				kind: "refused",
				detail: `write refused (${put.status}) re-setting the readers of ${secret.name}`,
			};
		}
		return { kind: "error", detail: `re-setting the readers of ${secret.name}: ${put.status}` };
	} catch (err) {
		return { kind: "error", detail: errorMessage(err) };
	}
}
