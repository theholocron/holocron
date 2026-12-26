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

/** The container and scheme arguments every `xcodebuild` call takes. */
const containerArgs = (app: AppleApp): string[] => [
	app.container.kind === "project" ? "-project" : "-workspace",
	app.container.path,
	"-scheme",
	app.scheme,
];

/**
 * The arguments of the signed build `install` makes. Signing is automatic, and Xcode may update the provisioning
 * profile. Registering the device with the account is a separate flag, because it uses one of the account's yearly device
 * places, so it is passed only when the person asked for it with `--register`.
 *
 * @param app - The app.
 * @param destination - The `-destination` value, `id=<device>` or `platform=macOS`.
 * @param derivedData - Where the build's products go.
 * @param register - Whether the person allowed registering the device.
 */
export function signedBuildArgs(app: AppleApp, destination: string, derivedData: string, register: boolean): string[] {
	return [
		"build",
		...containerArgs(app),
		"-destination",
		destination,
		"-derivedDataPath",
		derivedData,
		"-allowProvisioningUpdates",
		...(register ? ["-allowProvisioningDeviceRegistration"] : []),
	];
}

/** The arguments that make `xcodebuild` print the build settings of a build as JSON, to find the product it made. */
export function buildSettingsArgs(app: AppleApp, destination: string, derivedData: string): string[] {
	return [
		"-showBuildSettings",
		"-json",
		...containerArgs(app),
		"-destination",
		destination,
		"-derivedDataPath",
		derivedData,
	];
}

/**
 * The app bundle a build made, from the JSON `xcodebuild -showBuildSettings -json` prints: the target whose product is an
 * `.app` with the app's bundle ID, else the first `.app`. `undefined` when the text is not that or names no app.
 *
 * @param json - What `xcodebuild` printed.
 * @param bundleId - The app's bundle ID.
 */
export function builtProductPath(json: string, bundleId: string): string | undefined {
	let parsed: unknown;
	try {
		parsed = JSON.parse(json);
	} catch {
		return undefined;
	}
	if (!Array.isArray(parsed)) return undefined;
	const apps = (parsed as unknown[])
		.map((entry) =>
			typeof entry === "object" && entry !== null
				? (entry as { buildSettings?: unknown }).buildSettings
				: undefined
		)
		.filter((settings): settings is Record<string, unknown> => typeof settings === "object" && settings !== null)
		.filter(
			(settings) =>
				typeof settings["FULL_PRODUCT_NAME"] === "string" && settings["FULL_PRODUCT_NAME"].endsWith(".app")
		);
	const chosen = apps.find((settings) => settings["PRODUCT_BUNDLE_IDENTIFIER"] === bundleId) ?? apps[0];
	const dir = chosen?.["TARGET_BUILD_DIR"];
	return chosen !== undefined && typeof dir === "string"
		? join(dir, chosen["FULL_PRODUCT_NAME"] as string)
		: undefined;
}
