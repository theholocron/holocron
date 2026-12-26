import { type MenuEntry } from "@theholocron/kyber/menu";

export const installEntry: MenuEntry = {
	name: "install",
	description: "Install an Xcode app on a device over the copy that is there (or agent skills with `install skills`)",
	positionals: [{ key: "app", message: "App to install (apps[].name):", type: "input" }],
	skipOptions: ["device", "register", "yes"],
	supportsDryRun: true,
};
