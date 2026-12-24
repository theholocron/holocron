// The example domain interface: a registry that holds named items. A command depends on this interface and never on
// the vendor behind it, so a new vendor is one new file in `src/adapters/` and one line in `src/config.ts`.

export interface RegistryItem {
	id: string;
	name: string;
}

export interface RegistryProvider {
	/** Look an item up by name. Resolves `null` when it does not exist (not an error: it is what makes a step idempotent). */
	getItem(name: string): Promise<RegistryItem | null>;

	/**
	 * Create an item. Throws `ProviderApiError` with status 409 when it already exists, so a caller that raced another
	 * run can treat that as success.
	 */
	createItem(name: string): Promise<RegistryItem>;
}
