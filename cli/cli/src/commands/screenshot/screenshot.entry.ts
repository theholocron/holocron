import { type MenuEntry } from "@theholocron/kyber/menu";

export const screenshotEntry: MenuEntry = {
	name: "screenshot",
	description: "Capture the pages `screenshots` lists into committed files, and show them in the pull request's body",
	positionals: [],
	options: [
		{ key: "app", flag: "--app", type: "input", message: "Only this app (blank for all):" },
		{
			key: "body",
			flag: "--body",
			type: "confirm",
			message: "Put the committed screenshots in the pull request's body?",
		},
		{
			key: "check",
			flag: "--check",
			type: "confirm",
			message: "Only check that the committed screenshots are current?",
		},
	],
	skipOptions: ["base-url", "show-before"],
	supportsDryRun: true,
};
