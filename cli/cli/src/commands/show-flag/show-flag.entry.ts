import { type MenuEntry } from "@theholocron/kyber/menu";

export const showFlagEntry: MenuEntry = {
	name: "show flag",
	description: "Show one feature flag: type, description, allowed values and what each environment serves now",
	positionals: [
		{ key: "app", message: "App:", type: "input" },
		{ key: "key", message: "Flag key:", type: "input" },
	],
	options: [],
	skipOptions: [],
	supportsDryRun: false,
};
