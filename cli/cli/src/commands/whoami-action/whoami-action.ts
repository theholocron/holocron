import { describeError } from "@theholocron/kyber/ui";

import type { ProviderAction, ProviderRow } from "../../plugin/index.js";
import { tokenExpectations } from "../token-expectations/index.js";
import { DEFAULT_TOKEN_ROTATION, type TokenLifetime, tokenRotationRows } from "../token-rotation/index.js";
import type { WhoamiInput } from "./whoami-action.type.js";

/**
 * A provider's `whoami` (`holocron provider <name> whoami`): who its token belongs to, when it stops working and what
 * the plugin declares it may do. Read-only, one row per fact, and a failing step is a row, not the end of the run. The
 * token and its value are never printed: only the vendor's own description of it (`verifyToken`'s subject), dates and
 * permission names.
 *
 * The permission row lists what each layer's declaration (`PluginToken.expect`) says the token needs and must not
 * have, and names the probe that proves it against the vendor: a vendor's API rarely says what a token may do, so
 * `whoami` reports the declaration and does not claim more than it has read.
 */
export function whoamiAction(input: WhoamiInput): ProviderAction {
	return async () => {
		const id = (suffix: string): string => `${input.provider}:whoami:${suffix}`;
		let token: string;
		try {
			token = input.token();
		} catch (err) {
			return [
				{
					id: id("token"),
					title: `${input.provider} token`,
					status: "fail",
					detail: describeError(err),
					problems: [],
				},
			];
		}
		const rows: ProviderRow[] = [];
		const verified = await input
			.verify(token)
			.catch((err: unknown) => ({ ok: false, message: describeError(err) }) as const);
		rows.push(
			verified.ok
				? { id: id("identity"), title: "identity", status: "ok", detail: verified.subject, problems: [] }
				: {
						id: id("identity"),
						title: "identity",
						status: "fail",
						detail: "the provider did not accept the token",
						problems: [verified.message],
					}
		);
		if (!verified.ok) return rows;

		let lifetime: TokenLifetime | undefined = verified.expiresAt ? { expiresAt: verified.expiresAt } : undefined;
		let lifetimeProblem: string | undefined;
		if (input.lifetime) {
			try {
				lifetime = (await input.lifetime(token)) ?? lifetime;
			} catch (err) {
				lifetimeProblem = describeError(err);
			}
		}
		const policy = tokenExpectations(input.tokens)[0]?.rotation ?? DEFAULT_TOKEN_ROTATION;
		if (lifetimeProblem) {
			rows.push({
				id: id("rotation"),
				title: "rotation",
				status: "skip",
				detail: `the provider's expiry could not be read: ${lifetimeProblem}`,
				problems: [],
			});
		} else {
			for (const row of tokenRotationRows(lifetime, policy, (input.now ?? (() => new Date()))())) {
				// The rotation rows are `ok`, `fail` or `info` (never a heading), each with a detail.
				const detail = String(row.detail);
				rows.push({
					id: id(row.label),
					title: row.label,
					status: row.status === "ok" || row.status === "fail" ? row.status : "skip",
					detail,
					problems: row.status === "fail" ? [detail] : [],
				});
			}
		}

		const declared = tokenExpectations(input.tokens);
		const prove = input.proveWith ?? `holocron probe ${input.provider} token --environment <layer>`;
		rows.push(
			declared.length === 0
				? {
						id: id("permissions"),
						title: "permissions",
						status: "skip",
						detail: `the plugin declares none for this token; ${input.provider} does not say what a token may do`,
						problems: [],
					}
				: {
						id: id("permissions"),
						title: "permissions",
						status: "skip",
						detail: `declared, not read from ${input.provider}: ${declared
							.map((e) => `${e.layer} ${describeRules(e.required, e.absent)}`)
							.join("; ")}. Prove it with \`${prove}\``,
						problems: [],
					}
		);
		return rows;
	};
}

/** `needs pages; must not have dns, routes`, or `no permission rules` for a layer that only holds the token. */
function describeRules(required: readonly string[], absent: readonly string[]): string {
	if (required.length === 0 && absent.length === 0) return "holds it, no permission rules";
	return [
		required.length > 0 ? `needs ${required.join(", ")}` : "",
		absent.length > 0 ? `must not have ${absent.join(", ")}` : "",
	]
		.filter(Boolean)
		.join("; ");
}
