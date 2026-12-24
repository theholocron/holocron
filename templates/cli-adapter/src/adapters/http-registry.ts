// An HTTP implementation of RegistryProvider. Replace it with the vendor you talk to; keep its shape: constructor
// options with an injectable `fetch`, one private `request()` that turns every failure into a ProviderApiError, and
// raw response shapes kept narrow (only the fields the domain uses).

import { ProviderApiError } from "../domain/errors";
import type { RegistryItem, RegistryProvider } from "../domain/registry";

const PROVIDER = "example";
const DEFAULT_BASE_URL = "https://api.example.com/v1";

export interface HttpRegistryProviderOptions {
	token: string;
	/** Defaults to the example API; set it (or `EXAMPLE_API_URL`) to point somewhere else. */
	baseUrl?: string;
	/** Override for tests. Defaults to the global `fetch`. */
	fetch?: typeof fetch;
}

export class HttpRegistryProvider implements RegistryProvider {
	private readonly fetch: typeof fetch;
	private readonly baseUrl: string;

	constructor(private readonly options: HttpRegistryProviderOptions) {
		this.fetch = options.fetch ?? globalThis.fetch;
		this.baseUrl = options.baseUrl ?? DEFAULT_BASE_URL;
	}

	async getItem(name: string): Promise<RegistryItem | null> {
		try {
			return mapItem(await this.request<ItemShape>("GET", `/items/${encodeURIComponent(name)}`));
		} catch (e) {
			if (e instanceof ProviderApiError && e.status === 404) return null;
			throw e;
		}
	}

	async createItem(name: string): Promise<RegistryItem> {
		return mapItem(await this.request<ItemShape>("POST", "/items", { name }));
	}

	private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
		const url = `${this.baseUrl}${path}`;
		let response: Response;
		try {
			response = await this.fetch(url, {
				method,
				headers: {
					Authorization: `Bearer ${this.options.token}`,
					"Content-Type": "application/json",
					Accept: "application/json",
				},
				...(body !== undefined ? { body: JSON.stringify(body) } : {}),
			});
		} catch (e) {
			const detail = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
			throw new ProviderApiError(PROVIDER, 0, `fetch ${method} ${url} failed: ${detail}`);
		}
		if (!response.ok) throw new ProviderApiError(PROVIDER, response.status, await response.text());
		return (await response.json()) as T;
	}
}

interface ItemShape {
	id: string;
	name: string;
}

function mapItem(raw: ItemShape): RegistryItem {
	return { id: raw.id, name: raw.name };
}
