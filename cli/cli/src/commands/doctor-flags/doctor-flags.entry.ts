import { type MenuEntry } from "@theholocron/kyber/menu";

export const doctorFlagsEntry: MenuEntry = {
	name: "doctor flags",
	description:
		"Compare the feature flags each app declares with what the provider holds: missing, different, bad access (read-only)",
	positionals: [],
	skipOptions: ["all", "repo"],
	supportsDryRun: false,
};
