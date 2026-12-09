import { type MenuEntry } from "@theholocron/kyber/menu";

export const cutoverCircleciEntry: MenuEntry = {
	name: "cutover circleci",
	description:
		"Start a CircleCI pipeline with the holocron_cutover parameter set, so the fallback runs the repo's checks while GitHub Actions is down",
	positionals: [],
	options: [
		{ key: "branch", flag: "--branch", type: "input", message: "Branch to run on (default: the checked-out one):" },
		{
			key: "status",
			flag: "--status",
			type: "confirm",
			message: "Only show the latest workflows (start nothing)?",
		},
	],
	skipOptions: ["yes"],
	supportsDryRun: true,
};
