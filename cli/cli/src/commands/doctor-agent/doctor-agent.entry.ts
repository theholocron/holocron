import { type MenuEntry } from "@theholocron/kyber/menu";

export const doctorAgentEntry: MenuEntry = {
	name: "doctor agent",
	description:
		"Check the agent setup: the Service Account's token file, that it reads the agent Environment and no other, and the agent tokens still to make (read-only)",
	positionals: [],
	skipOptions: ["all", "repo"],
	supportsDryRun: false,
};
