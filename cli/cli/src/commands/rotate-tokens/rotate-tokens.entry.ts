import { type MenuEntry } from "@theholocron/kyber/menu";

export const rotateTokensEntry: MenuEntry = {
	name: "rotate tokens",
	description: "Replace the tokens `doctor tokens` reports as due, for the providers that can make one",
	positionals: [],
	options: [
		{
			key: "env",
			flag: "--env",
			type: "input",
			message: "Only this layer (local, dev, ci, prod or preview; blank for all):",
		},
	],
	skipOptions: ["yes"],
	supportsDryRun: true,
};
