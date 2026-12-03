import { type MintTokenInput, type MintTokenResult, tokenExpectations } from "@theholocron/cli";

import { resolveToken, tokens } from "../auth.js";
import type { PluginContext } from "../index.js";
import type { Permission } from "../probes/token/expectations.js";

/** Where a permission applies: one account, or every zone in it. */
type Resource = "account" | "zone";

/**
 * The Cloudflare permission group each declared permission needs, by the names Cloudflare has used for it, first match
 * wins (the dashboard says `Cloudflare Pages: Edit`, the API's group is named differently, and neither is certain, so a
 * name that matches none is an error that lists the near ones, never a guess).
 */
const GROUPS: Record<Permission, { resource: Resource; names: readonly string[] }> = {
	zone: { resource: "zone", names: ["Zone Read"] },
	dns: { resource: "zone", names: ["DNS Write"] },
	routes: { resource: "zone", names: ["Workers Routes Write"] },
	scripts: { resource: "account", names: ["Workers Scripts Write"] },
	pages: { resource: "account", names: ["Pages Write", "Cloudflare Pages Write"] },
	tunnels: { resource: "account", names: ["Cloudflare Tunnel Write", "Tunnel Write"] },
	notifications: { resource: "account", names: ["Notifications Write", "Account Notifications Write"] },
};

const DAY_MS = 86_400_000;

/**
 * Makes a Cloudflare API token for a layer, scoped to exactly the permissions the plugin declares it `required` there
 * (`PluginToken.expect`), through `POST /user/tokens`. The calling token needs `API Tokens: Edit`. It refuses (nothing is
 * made) a layer with no declared permissions, a missing account id, and a permission whose group Cloudflare does not
 * list, so a token is never broader than the declaration. The value is returned, never printed.
 */
export async function mintCloudflareToken(ctx: PluginContext, input: MintTokenInput): Promise<MintTokenResult> {
	const declared = tokenExpectations(tokens, { layer: input.layer })[0];
	if (!declared || declared.required.length === 0) {
		throw new Error(
			`the Cloudflare token declares no permissions for \`${input.layer}\`, so none can be made for it; ` +
				"a token with no declared scope is never made"
		);
	}
	const { accountId } = ctx.options;
	if (!accountId) {
		throw new Error(
			"a Cloudflare accountId is required to make a token: set it in the plugin options or CLOUDFLARE_ACCOUNT_ID"
		);
	}

	const client = ctx.client();
	const available = await client.tokens.permissionGroups();
	const wanted = declared.required.map((permission) => {
		// `EXPECTED` names only `Permission`s, so every declared one has an entry here.
		const group = GROUPS[permission as Permission];
		const found = available.find((g) => group.names.includes(g.name));
		if (!found) {
			const near = available
				.filter((g) => g.name.toLowerCase().includes(permission.toLowerCase().slice(0, 4)))
				.map((g) => g.name);
			throw new Error(
				`Cloudflare has no permission group for \`${permission}\` (looked for ${group.names.join(" or ")})` +
					(near.length > 0 ? `; near names: ${near.slice(0, 5).join(", ")}` : "")
			);
		}
		return { permission, resource: group.resource, id: found.id };
	});

	const policies = (["account", "zone"] as const).flatMap((resource) => {
		const ids = wanted.filter((w) => w.resource === resource).map((w) => ({ id: w.id }));
		if (ids.length === 0) return [];
		const key =
			resource === "account" ? `com.cloudflare.api.account.${accountId}` : `com.cloudflare.api.account.zone.*`;
		return [{ effect: "allow" as const, resources: { [key]: "*" }, permission_groups: ids }];
	});

	const now = (input.now ?? (() => new Date()))();
	const days = input.expiresInDays ?? declared.rotation.maxAgeDays;
	const created = await client.tokens.create({
		name: input.name,
		policies,
		expires_on: new Date(now.getTime() + days * DAY_MS).toISOString(),
	});
	if (!created.value) throw new Error("Cloudflare made the token but returned no value");

	return {
		value: created.value,
		envName: resolveToken.token.envName,
		id: created.id,
		...(created.expires_on ? { expiresAt: created.expires_on } : {}),
		notes: [
			`scoped to ${wanted.map((w) => `${w.permission} (${w.resource})`).join(", ")}, the permissions declared for \`${input.layer}\``,
			...(wanted.some((w) => w.resource === "zone") ? ["zone permissions cover every zone in the account"] : []),
		],
	};
}
