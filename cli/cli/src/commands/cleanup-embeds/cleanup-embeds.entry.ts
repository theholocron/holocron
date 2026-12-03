import { type MenuEntry } from "@theholocron/kyber/menu";

export const cleanupEmbedsEntry: MenuEntry = {
	name: "cleanup embeds",
	description: "Hide the link-preview cards under the messages already in a text channel, keeping the links",
	positionals: [],
	options: [
		{
			key: "channel",
			flag: "--channel",
			type: "input",
			message: "Which text channel (a name, with or without #; leave empty for alerts releases deploys sync):",
		},
		{
			key: "limit",
			flag: "--limit",
			type: "input",
			message: "How many of the newest messages to read in each channel (1 to 1000, default 200):",
		},
	],
	skipOptions: ["yes", "provider"],
	supportsDryRun: true,
};
