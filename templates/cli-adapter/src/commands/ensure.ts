// `ensure item <name>`: the example command. One file per command; it depends on `Adapters` and `Io` only.
//
// The two rules of the pattern, both visible here:
//   - Soft-skip over hard-fail: a missing dependency (the token is unset) skips the step with a note and exits 0,
//     unless the caller passes `--require`, which makes the same condition a failure.
//   - Idempotent: check, then create, and treat "already exists" (the lookup finds it, or the create answers 409,
//     because another run won the race) as success. Running the command twice changes nothing the second time.

import type { CommandModule } from "yargs";

import type { Adapters } from "../config";
import { MissingConfigError, ProviderApiError } from "../domain/errors";
import type { RegistryItem, RegistryProvider } from "../domain/registry";
import { emit, type Io } from "../output";

export type EnsureOutcome = "created" | "exists";

/** Business logic, free of yargs and of output, so a test calls it with a fake provider. */
export async function ensureItem(
	provider: RegistryProvider,
	name: string
): Promise<{ outcome: EnsureOutcome; item: RegistryItem }> {
	const existing = await provider.getItem(name);
	if (existing) return { outcome: "exists", item: existing };
	try {
		return { outcome: "created", item: await provider.createItem(name) };
	} catch (e) {
		if (e instanceof ProviderApiError && e.status === 409) {
			const raced = await provider.getItem(name);
			if (raced) return { outcome: "exists", item: raced };
		}
		throw e;
	}
}

interface EnsureItemArgs {
	name: string;
	json: boolean;
	require: boolean;
}

export function ensureCommand(adapters: Adapters, io: Io): CommandModule {
	return {
		command: "ensure",
		describe: "Make sure something exists",
		builder: (yargs) =>
			yargs
				.command<EnsureItemArgs>({
					command: "item <name>",
					describe: "Create the item in the registry unless it already exists",
					builder: (y) =>
						y
							.positional("name", { type: "string", demandOption: true, describe: "Item name" })
							.option("json", { type: "boolean", default: false, describe: "Emit raw JSON" })
							.option("require", {
								type: "boolean",
								default: false,
								describe: "Fail instead of skipping when EXAMPLE_API_TOKEN is not set",
							}),
					handler: async ({ name, json, require }) => {
						let provider: RegistryProvider;
						try {
							provider = adapters.registry();
						} catch (e) {
							if (e instanceof MissingConfigError && !require) {
								emit(
									io,
									json,
									{ ok: true, skipped: true, reason: e.message },
									() => `${io.colors.warn("skipped")} ${name}: ${e.variable} is not set`
								);
								return;
							}
							throw e;
						}
						const { outcome, item } = await ensureItem(provider, name);
						emit(io, json, { ok: true, outcome, id: item.id, name: item.name }, () =>
							outcome === "created"
								? `${io.colors.success("✓")} created ${io.colors.resource(item.name)}`
								: `${io.colors.warn("•")} ${io.colors.resource(item.name)} already exists`
						);
					},
				})
				.demandCommand(1),
		handler: () => {},
	};
}
