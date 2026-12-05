import { type MenuEntry } from "@theholocron/kyber/menu";

export const syncTemplatesEntry: MenuEntry = {
	name: "sync templates",
	description: "Publish each templates/<type>/ folder to its template repo and tag it with the templates version",
	positionals: [],
	options: [],
	skipOptions: ["yes", "template"],
	supportsDryRun: true,
};
