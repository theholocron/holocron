import { type MenuEntry } from "@theholocron/kyber/menu";

export const startAgentEntry: MenuEntry = {
	name: "start agent",
	description:
		"Start an agent's program with the credentials of the `agent` Environment and nothing else (the program follows `--`)",
	positionals: [],
	options: [],
	skipOptions: [],
	supportsDryRun: true,
};
