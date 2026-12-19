import { type MenuEntry } from "@theholocron/kyber/menu";

export const checkReleaseEntry: MenuEntry = {
	name: "check release",
	description:
		"Show what the next release of each version group holds and where each one is: nothing, not started, pending, released or failed (read-only)",
	positionals: [],
	options: [
		{ key: "watch", flag: "--watch", type: "confirm", message: "Keep reading until every group is done?" },
		{ key: "commits", flag: "--commits", type: "confirm", message: "List the commits that count?" },
	],
	skipOptions: ["branch", "timeout", "interval", "fetch", "json"],
	supportsDryRun: false,
};
