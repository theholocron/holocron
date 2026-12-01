import { type MenuEntry } from "@theholocron/kyber/menu";

export const syncReleasesEntry: MenuEntry = {
	name: "sync releases",
	description: "Announce a release in the releases channel, with a thread listing each package",
	positionals: [],
	options: [
		{ key: "from", flag: "--from", type: "input", message: "The commit the release started from:" },
		{ key: "tag", flag: "--tag", type: "input", message: "The release's tag (v5.0.0-alpha.1):" },
	],
	skipOptions: ["to", "channel", "provider", "yes"],
	supportsDryRun: true,
};
