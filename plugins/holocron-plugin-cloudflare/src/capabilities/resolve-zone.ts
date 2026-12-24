import { ProviderApiError } from "@theholocron/cli";

import type { CloudflareClient } from "../rest.js";

/** How many zone names the "not found" message lists before it says how many more there are. */
const MAX_LISTED_ZONES = 10;

/**
 * What the token can see, as the tail of the "not found" message: the zone names only, never an id. Throws when the
 * zones cannot be listed, so the caller keeps its own message.
 */
async function describeVisibleZones(client: () => Pick<CloudflareClient, "zones">): Promise<string> {
	const zones = await client().zones.list();
	const names = zones.map((zone) => zone.name).sort();
	if (names.length === 0) {
		return "this token sees no zones at all (it may lack Zone:Read)";
	}
	const shown = names.slice(0, MAX_LISTED_ZONES).join(", ");
	const more = names.length > MAX_LISTED_ZONES ? ` and ${names.length - MAX_LISTED_ZONES} more` : "";
	const count = names.length === 1 ? "1 zone" : `${names.length} zones`;
	return `this token sees ${count}: ${shown}${more} (a token scoped to other zones cannot manage this domain)`;
}

/**
 * The error for a domain no zone matches. The message names the zones the token can see, because a token scoped to
 * other zones finds nothing here and the bare message reads like a typo. When the zones cannot be listed, the
 * message is the plain one: this lookup never hides the failure that matters or throws a different error.
 */
async function zoneNotFound(client: () => Pick<CloudflareClient, "zones">, domain: string): Promise<ProviderApiError> {
	const base = `No Cloudflare zone found for domain: ${domain}`;
	try {
		return new ProviderApiError(`${base}; ${await describeVisibleZones(client)}`, 404, undefined);
	} catch {
		return new ProviderApiError(base, 404, undefined);
	}
}

/**
 * Walks from the full domain up to its apex to find the Cloudflare zone and returns the zone's id, remembering it in
 * `cache`. For `api.staging.example.com` it tries `api.staging.example.com`, then `staging.example.com`, then
 * `example.com`. When none is a zone the token can see, it throws a 404 `ProviderApiError` that lists the zone names
 * the token can see.
 */
export async function resolveZone(
	client: () => Pick<CloudflareClient, "zones">,
	cache: Map<string, string>,
	domain: string
): Promise<string> {
	const cached = cache.get(domain);
	if (cached) return cached;

	const parts = domain.split(".");
	for (let i = 0; i < parts.length - 1; i++) {
		const candidate = parts.slice(i).join(".");
		const zones = await client().zones.list({ name: candidate });
		if (zones.length > 0) {
			cache.set(domain, zones[0]!.id);
			return zones[0]!.id;
		}
	}
	throw await zoneNotFound(client, domain);
}
