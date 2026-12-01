import { type MenuEntry } from "@theholocron/kyber/menu";

import { PUBLISH_OTP_OPTION } from "./publish.entry.js";

export const publishApproveEntry: MenuEntry = {
	name: "publish approve",
	description: "Approve the npm stages a first publish left pending",
	positionals: [],
	options: [PUBLISH_OTP_OPTION],
	skipOptions: ["group", "package", "exclude-group", "yes"],
	supportsDryRun: true,
};
