import { type MenuEntry } from "@theholocron/kyber/menu";

export const syncPrsEntry: MenuEntry = {
	name: "sync prs",
	description: "Keep the pull request forum's posts in step with GitHub",
	positionals: [],
	options: [],
	skipOptions: ["provider", "yes", "repo"],
	supportsDryRun: true,
};
