import { type MenuEntry } from "@theholocron/kyber/menu";

export const providerEntry: MenuEntry = {
	name: "provider",
	description:
		"List the providers that have their own setup, doctor, whoami, token or revoke (`provider <name> setup|doctor|whoami|token|revoke` runs one)",
	positionals: [],
	// The provider names come from the loaded plugins, so a bare run lists them; `--dry-run` previews a setup or a token.
	// `--with` names option files and pairs for a provider the config does not name: typed on the command line.
	// `--env`, `--name` and `--expires-in` are for `provider <name> token`, which is run with its provider typed.
	skipOptions: ["yes", "with", "env", "name", "expires-in"],
	supportsDryRun: false,
};
