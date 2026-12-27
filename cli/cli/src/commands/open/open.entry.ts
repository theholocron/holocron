import { type MenuEntry } from "@theholocron/kyber/menu";

export const openEntry: MenuEntry = {
	name: "open",
	description: "Open an Xcode app's project in Xcode (or a tool with what it needs filled in from the vault)",
	positionals: [{ key: "app", message: "App to open (apps[].name):", type: "input" }],
	skipOptions: ["yes"],
	supportsDryRun: true,
};
