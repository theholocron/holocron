import { type MenuEntry } from "@theholocron/kyber/menu";

export const doctorCiEntry: MenuEntry = {
	name: "doctor ci",
	description:
		"Check the repo against the flat task vocabulary: aliases, caller names, the ci aggregate, home (read-only)",
	positionals: [],
	options: [
		{
			key: "shadow",
			flag: "--shadow",
			type: "confirm",
			message: "Also compare Sentinel's shadow aggregate with the Actions one?",
		},
		{
			key: "remote",
			flag: "--remote",
			type: "confirm",
			message:
				"Also check the hosted files over the network (the ci-v1 tag, what callers name at it, the frozen copies)?",
		},
		{
			key: "scan",
			flag: "--scan",
			type: "confirm",
			message: "Also list the org's repositories still calling the frozen .github files (clones every repo)?",
		},
	],
	skipOptions: ["all", "repo", "limit"],
	supportsDryRun: false,
};
