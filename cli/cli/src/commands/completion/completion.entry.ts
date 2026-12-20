import { type MenuEntry } from "@theholocron/kyber/menu";

import { COMPLETION_SHELLS } from "./completion.type.js";

export const completionEntry: MenuEntry = {
	name: "completion",
	description: "Print the shell completion script for holocron (bash or zsh)",
	positionals: [],
	options: [
		{
			key: "shell",
			flag: "--shell",
			type: "select",
			choices: [...COMPLETION_SHELLS],
			message: "Shell:",
		},
	],
	supportsDryRun: false,
};
