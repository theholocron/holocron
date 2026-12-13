import { type MenuEntry } from "@theholocron/kyber/menu";

export const updateGitHubAppEntry: MenuEntry = {
	name: "update github-app",
	description:
		"Suspend or resume a registered GitHub App's installations (dev, preview or prod), so it is sent no webhooks",
	positionals: [],
	options: [
		{ key: "layer", flag: "--layer", type: "input", message: "Layer (dev, preview or prod):" },
		{ key: "suspend", flag: "--suspend", type: "confirm", message: "Suspend it (no means resume)?" },
	],
	skipOptions: ["app", "resume", "yes"],
	supportsDryRun: true,
};
