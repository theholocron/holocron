const PAGE_SIZE = 100;
/** A stop for a response that never ends; 100 pages is 10,000 items, far past what these lists hold. */
const MAX_PAGES = 100;

/** One page of a list read: its items and, when GitHub reports it, the total across all pages. */
export interface Page<T> {
	items: T[];
	total?: number;
}

/**
 * Reads a GitHub list page by page (`per_page=100&page=N`) until a short page, the reported total
 * or the page cap, and returns every item. GitHub's default is 30 items a page, so a single
 * request silently drops the rest.
 */
export async function readAllPages<T>(read: (query: string) => Promise<Page<T>>): Promise<T[]> {
	const all: T[] = [];
	for (let page = 1; page <= MAX_PAGES; page += 1) {
		const batch = await read(`per_page=${PAGE_SIZE}&page=${page}`);
		all.push(...batch.items);
		if (batch.items.length < PAGE_SIZE || (batch.total !== undefined && all.length >= batch.total)) break;
	}
	return all;
}
