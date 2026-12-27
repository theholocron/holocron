import { createHash } from "node:crypto";
import { join } from "node:path";

import type { AppleApp } from "./apple-app.js";

/**
 * The folder Xcode puts a build's products in. It is one folder for each repository and app under the user's cache, so
 * two checkouts of the same repository never share one and a build never lands inside a working tree.
 *
 * @param cacheRoot - The user's cache folder.
 * @param app - The app.
 */
export function derivedDataPath(cacheRoot: string, app: Pick<AppleApp, "name" | "repoRoot">): string {
	const repo = createHash("sha256").update(app.repoRoot).digest("hex").slice(0, 12);
	return join(cacheRoot, "holocron", "apple", `${repo}-${app.name}`, "DerivedData");
}

/**
 * The arguments of `xcodebuild build` or `xcodebuild test`. They run from the app's folder, so the project path is the
 * one the config gives. Nothing is signed: the product is for the simulator or for this Mac and is never installed.
 *
 * @param app - The app.
 * @param action - `build` or `test`.
 * @param destination - The `-destination` value.
 * @param derivedData - Where the build's products go.
 */
export function xcodebuildArgs(
	app: AppleApp,
	action: "build" | "test",
	destination: string,
	derivedData: string
): string[] {
	return [
		action,
		app.container.kind === "project" ? "-project" : "-workspace",
		app.container.path,
		"-scheme",
		app.scheme,
		"-destination",
		destination,
		"-derivedDataPath",
		derivedData,
		"CODE_SIGNING_ALLOWED=NO",
	];
}
