import { type MenuEntry } from "@theholocron/kyber/menu";

export const doctorNativeEntry: MenuEntry = {
	name: "doctor native",
	description: "Check what is missing on this machine for the Xcode apps the repository declares (read-only)",
	positionals: [],
	skipOptions: ["all", "repo"],
	supportsDryRun: false,
};
