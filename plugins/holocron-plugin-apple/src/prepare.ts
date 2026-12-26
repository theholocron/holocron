import { join } from "node:path";

import type { NativeApp, NativeResult } from "@theholocron/cli";

import { type AppleApp, AppleConfigError, parseAppleApp } from "./apple-app.js";
import { type AppleContext, result } from "./context.js";

/**
 * What every command checks before it starts: the app's config, that this is a Mac (a dry run only prints, so it works
 * anywhere) and that the files a clone may not have are there. Returns the checked app, or the result that ends the
 * command: nothing has been started when it does.
 *
 * @param ctx - The machine.
 * @param native - The app as the CLI hands it over.
 * @param dryRun - Whether the command only prints what it would run.
 * @param needs - What the command is, for the message off a Mac (`building an Apple app`).
 */
export function prepare(
	ctx: AppleContext,
	native: NativeApp,
	dryRun: boolean,
	needs: string
): { app: AppleApp } | { done: NativeResult } {
	let app: AppleApp;
	try {
		app = parseAppleApp(native);
	} catch (error) {
		if (error instanceof AppleConfigError) return { done: result("fail", error.message) };
		throw error;
	}
	if (!dryRun && ctx.platform !== "darwin") {
		return { done: result("skip", `${needs} needs a Mac with Xcode (this is ${ctx.platform})`) };
	}
	for (const required of app.requires) {
		if (!ctx.exists(join(app.dir, required.path))) {
			return {
				done: result(
					"fail",
					`${required.path} is missing${required.hint ? `: ${required.hint}` : ""}; nothing was started`
				),
			};
		}
	}
	return { app };
}
