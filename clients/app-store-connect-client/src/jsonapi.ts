import type { RestClient } from "./utils.js";

/** One resource of a JSON:API response. */
export interface AscResource<Attributes = Record<string, unknown>> {
	/** The resource's id. */
	id: string;
	/** The resource's type (`apps`, `builds`, ...). */
	type: string;
	/** Its attributes. */
	attributes?: Attributes;
}

/** A list response: the resources and, when there are more, the link to the next page. */
export interface AscList<Resource> {
	/** This page's resources. */
	data?: Resource[];
	/** `next` is the full address of the next page, on Apple's own host. */
	links?: { next?: string | null };
}

/** The path and query of a page the API linked to, only when the link is on the API's own host. */
export function nextPath(next: string | undefined, baseUrl: string): string | undefined {
	if (next === undefined) return undefined;
	let link: URL;
	let base: URL;
	try {
		link = new URL(next);
		base = new URL(baseUrl);
	} catch {
		return undefined;
	}
	// A link to anywhere else is never followed: the token goes only to Apple's host.
	if (link.origin !== base.origin) return undefined;
	return `${link.pathname}${link.search}`;
}

/** A list could not be read in full. Its message deliberately contains no response data or page URL. */
export class IncompleteAscListError extends Error {
	override name = "IncompleteAscListError";
}

/**
 * Reads every page of a list: the first request, then each `links.next` while it is on Apple's host. A token that ends
 * between two pages is no problem, because each request asks the signer for a valid one.
 *
 * @param rest - The REST client.
 * @param path - The first page's path.
 * @param query - The first page's query.
 * @param limit - The most pages to read (default 20), so a runaway link cannot loop forever.
 * @throws {IncompleteAscListError} When page data, a continuation link, or the page cap prevents a complete result.
 */
export async function listAll<Resource>(
	rest: RestClient,
	path: string,
	query: Record<string, string> = {},
	limit = 20
): Promise<Resource[]> {
	const all: Resource[] = [];
	let page = await rest.request<AscList<Resource>>(path, { query });
	for (let n = 1; ; n++) {
		if (!Array.isArray(page?.data)) {
			throw new IncompleteAscListError("App Store Connect returned a page without a resource list");
		}
		all.push(...page.data);
		const link = page.links?.next;
		if (link === undefined || link === null) return all;
		const next = nextPath(link, rest.baseUrl);
		if (next === undefined)
			throw new IncompleteAscListError("App Store Connect returned an invalid pagination link");
		if (n >= limit) throw new IncompleteAscListError("App Store Connect pagination limit reached");
		page = await rest.request<AscList<Resource>>(next);
	}
}
