import { type MenuEntry } from "@theholocron/kyber/menu";

export const syncFlagsEntry: MenuEntry = {
	name: "sync flags",
	description:
		"Make the feature flags each app declares and keep their descriptions and allowed values; never changes a current value",
	positionals: [],
	options: [],
	skipOptions: [],
	supportsDryRun: true,
};
