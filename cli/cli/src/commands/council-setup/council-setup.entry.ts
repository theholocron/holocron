import { type MenuEntry } from "@theholocron/kyber/menu";

export const councilSetupEntry: MenuEntry = {
	name: "setup council",
	description: "Install or update the Council Obsidian plugin in a vault",
	positionals: [],
	options: [
		{
			key: "vault",
			flag: "--vault",
			type: "input",
			message: "Vault folder (leave out to use the configured ideas vault):",
		},
	],
	skipOptions: ["yes"],
	supportsDryRun: true,
};
