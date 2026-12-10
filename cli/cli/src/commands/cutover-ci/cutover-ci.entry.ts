import { type MenuEntry } from "@theholocron/kyber/menu";

export const cutoverCiEntry: MenuEntry = {
	name: "cutover ci",
	description:
		"Start a run on another ci provider so it runs the repo's checks while GitHub Actions is down (Actions is not turned off)",
	positionals: [],
	options: [
		{
			key: "to",
			flag: "--to",
			type: "input",
			required: true,
			message: "Cut over to which ci provider (circleci):",
		},
		{ key: "from", flag: "--from", type: "input", message: "From which (default: the configured ci provider):" },
		{ key: "branch", flag: "--branch", type: "input", message: "Branch to run on (default: the checked-out one):" },
		{ key: "status", flag: "--status", type: "confirm", message: "Only show the newest runs (start nothing)?" },
	],
	skipOptions: ["yes"],
	supportsDryRun: true,
};
