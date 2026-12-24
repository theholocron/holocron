// The fake adapter for tests: an in-memory RegistryProvider that records its calls. Commands are tested against it,
// so no test touches the network. `raceOnCreate` makes the next create answer 409 as if another run created the item
// between the check and the create.

import { ProviderApiError } from "../domain/errors";
import type { RegistryItem, RegistryProvider } from "../domain/registry";

export class FakeRegistryProvider implements RegistryProvider {
	readonly items = new Map<string, RegistryItem>();
	readonly calls: string[] = [];
	raceOnCreate = false;
	private seq = 0;

	constructor(initial: string[] = []) {
		for (const name of initial) this.add(name);
	}

	async getItem(name: string): Promise<RegistryItem | null> {
		this.calls.push(`get ${name}`);
		return this.items.get(name) ?? null;
	}

	async createItem(name: string): Promise<RegistryItem> {
		this.calls.push(`create ${name}`);
		if (this.raceOnCreate) {
			this.raceOnCreate = false;
			this.add(name);
			throw new ProviderApiError("fake", 409, "already exists");
		}
		if (this.items.has(name)) throw new ProviderApiError("fake", 409, "already exists");
		return this.add(name);
	}

	private add(name: string): RegistryItem {
		const item = { id: `item_${++this.seq}`, name };
		this.items.set(name, item);
		return item;
	}
}
