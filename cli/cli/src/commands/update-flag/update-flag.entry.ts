import { type MenuEntry } from "@theholocron/kyber/menu";

export const updateFlagEntry: MenuEntry = {
	name: "update flag",
	description: "Set the value one environment serves for a feature flag; production always asks first",
	positionals: [
		{ key: "app", message: "App:", type: "input" },
		{ key: "key", message: "Flag key:", type: "input" },
	],
	options: [
		{ key: "env", flag: "--env", type: "input", message: "Environment (production, preview, development):" },
		{ key: "value", flag: "--value", type: "input", message: "New value:" },
	],
	skipOptions: ["yes"],
	supportsDryRun: true,
};
