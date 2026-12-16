import type { CheckRow } from "@theholocron/kyber/ui";

/**
 * Whether the instance's environment names the accounts Sentinel serves (`SENTINEL_ALLOWED_OWNERS`, #3322). Set: the
 * logins, which are public. Unset: a skip, because a Sentinel that serves every account is only safe while the App is
 * private, and the doctor cannot tell from here whether it is public. Never a failure, so a private App stays green.
 *
 * @param name - The instance's name.
 * @param values - The variables of its vault environment.
 * @returns The row.
 */
export function allowedOwnersRow(name: string, values: Record<string, string>): CheckRow {
	const logins = (values.SENTINEL_ALLOWED_OWNERS ?? "")
		.split(",")
		.map((login) => login.trim())
		.filter((login) => login !== "");
	const base = { id: `${name}:allowed-owners`, title: `${name}: allowed-owners`, problems: [] };
	return logins.length > 0
		? { ...base, status: "ok", detail: `serves only ${logins.join(", ")}` }
		: {
				...base,
				status: "skip",
				detail: "SENTINEL_ALLOWED_OWNERS is not set, so every account that installs the App is served: set it before the App is made public",
			};
}
