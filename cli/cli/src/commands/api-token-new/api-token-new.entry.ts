import { type MenuEntry } from "@theholocron/kyber/menu";

export const apiTokenNewEntry: MenuEntry = {
	name: "new api-token",
	description: "Make a token through a provider's own API and hand it to the private import file",
	positionals: [{ key: "provider", message: "Provider (cloudflare, vercel):", type: "input" }],
	options: [
		{
			key: "env",
			flag: "--env",
			type: "input",
			required: true,
			message: "The layer that will hold the token (local, dev, ci, prod or preview):",
		},
		{ key: "name", flag: "--name", type: "input", message: "Name the vendor shows (blank for the default):" },
		{
			key: "expires-in",
			flag: "--expires-in",
			type: "input",
			message: "Days until it stops working (blank for the declared rotation):",
		},
	],
	skipOptions: ["yes"],
	supportsDryRun: true,
};
