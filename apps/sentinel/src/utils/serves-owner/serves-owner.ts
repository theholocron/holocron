/**
 * The accounts a delivery is about: the repository's owner, the organization of an organization-level event and the
 * account of an installation event, each as the login GitHub put in the payload (`repository.owner.login`,
 * `organization.login`, `installation.account.login`). The sender is left out: it is whoever acted, not whose
 * repository it is. Read from the verified payload, never from the request.
 *
 * @param raw - The delivery's payload.
 * @returns The logins the payload names, in that order, without repeats of the same spelling.
 */
export function deliveryOwners(raw: Record<string, unknown> | undefined): string[] {
	const field = (value: unknown, key: string): unknown =>
		typeof value === "object" && value !== null ? (value as Record<string, unknown>)[key] : undefined;
	const login = (value: unknown): string | undefined => {
		const name = field(value, "login");
		return typeof name === "string" && name.trim() !== "" ? name.trim() : undefined;
	};
	const found = [
		login(field(raw?.repository, "owner")),
		login(raw?.organization),
		login(field(raw?.installation, "account")),
	];
	return [...new Set(found.filter((name): name is string => name !== undefined))];
}

/**
 * The setting as a set of lower-case logins, or `undefined` when it is unset or holds no login (everything served).
 *
 * @param allowed - The setting.
 * @returns The logins, or `undefined` for no restriction.
 */
export function parseAllowedOwners(allowed: string | undefined): Set<string> | undefined {
	const names = (allowed ?? "")
		.split(",")
		.map((name) => name.trim().toLowerCase())
		.filter((name) => name !== "");
	return names.length === 0 ? undefined : new Set(names);
}

/**
 * Whether this instance serves a delivery, by the account it is about (`SENTINEL_ALLOWED_OWNERS`, #3322). The App can be
 * made public so a second organization can install it, and then anyone could install it too; Sentinel would fetch and
 * execute that repository's `holocron.config.ts` and spend the installation's quota. So the instance names the accounts
 * it serves, and this check runs first: before any client is built, any config read or any check posted.
 *
 * `allowed` is a comma-separated list of GitHub logins; entries are trimmed and matched case-insensitively (GitHub logins
 * are), empty entries are dropped. Unset or blank, every account is served (the behavior before the setting, so no
 * deployment breaks; the docs say to set it before the App is made public). With a list, **every** account the payload
 * names must be on it, and a payload that names none is refused rather than guessed at.
 *
 * @param allowed - The setting.
 * @param raw - The delivery's payload.
 * @returns `serves`, the accounts the payload names, and, when refused, the first one that is not on the list (`owner`,
 * absent when the payload names none).
 */
export function servesOwner(
	allowed: string | undefined,
	raw: Record<string, unknown> | undefined
): { serves: true; owners: string[] } | { serves: false; owners: string[]; owner?: string } {
	const owners = deliveryOwners(raw);
	const list = parseAllowedOwners(allowed);
	if (list === undefined) return { serves: true, owners };
	if (owners.length === 0) return { serves: false, owners };
	const refused = owners.find((owner) => !list.has(owner.toLowerCase()));
	return refused === undefined ? { serves: true, owners } : { serves: false, owners, owner: refused };
}
