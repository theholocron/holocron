import type { InferArgs } from "@theholocron/kyber/flags";
import type { Argv } from "yargs";

import type { GlobalArgs } from "../global-args/index.js";

export const installArgs = (y: Argv<GlobalArgs>) =>
	y
		.positional("app", {
			type: "string",
			describe:
				"An Xcode app of this repository, as `apps[].name` names it (`install skills` installs agent skills)",
		})
		// Not global: `install skills` must not inherit them.
		.option("device", {
			type: "string",
			global: false,
			describe:
				"The device to install on: a kind (`iphone`, `ipad`, `watch`, `vision`, `tv`), its name or its ID. Left out, `HOLOCRON_APPLE_DEVICE`, then the only connected device that fits the app",
		})
		.option("register", {
			type: "boolean",
			global: false,
			default: false,
			describe:
				"Allow registering the device with your Apple account if it is not there. This uses one of the account's yearly device places, so it is never done without this flag",
		})
		.option("yes", {
			type: "boolean",
			global: false,
			describe: "Go ahead without asking (required without a terminal)",
		});

export type InstallArgs = InferArgs<typeof installArgs>;
