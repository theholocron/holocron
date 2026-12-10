import { type MenuEntry } from "@theholocron/kyber/menu";

export const updateCiEntry: MenuEntry = {
	name: "update ci",
	description: "Turn the shadow runs beside GitHub Actions on or off (CircleCI), or read the switch",
	positionals: [],
	options: [
		{ key: "shadow", flag: "--shadow", type: "input", message: "Shadow runs, on or off (empty to only read):" },
		{ key: "status", flag: "--status", type: "confirm", message: "Only read the switch (change nothing)?" },
	],
	skipOptions: ["yes", "provider"],
	supportsDryRun: true,
};
