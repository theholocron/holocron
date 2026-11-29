import { type MenuEntry } from "@theholocron/kyber/menu";

export const newInstanceEntry: MenuEntry = {
	name: "new instance",
	description:
		"Make a whole app instance (project, domain, secrets, GitHub App, deploy), and name only the tokens a person creates",
	positionals: [{ key: "app", message: "App (a folder under apps/):", type: "input" }],
	options: [
		{
			key: "env",
			flag: "--env",
			type: "input",
			message: "Instance to make (preview):",
		},
	],
	skipOptions: ["yes"],
	supportsDryRun: true,
};
