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

/**
 * The arguments of `xcodebuild archive`: the app for devices of its platform, signed automatically. The build number is
 * passed as a build setting, so no file in the repository changes.
 *
 * @param app - The app.
 * @param destination - The `-destination` value, `generic/platform=iOS` and the like.
 * @param archivePath - Where the archive goes.
 * @param derivedData - Where the build's products go.
 * @param buildNumber - The `CURRENT_PROJECT_VERSION` for this archive.
 * @param auth - The `-authenticationKey…` arguments.
 * @param target - Apply additional settings only to preview archives.
 */
export function archiveArgs(
	app: AppleApp,
	destination: string,
	archivePath: string,
	derivedData: string,
	buildNumber: string,
	auth: readonly string[],
	target: "preview" | "production" = "preview"
): string[] {
	return [
		"archive",
		...containerArgs(app),
		"-destination",
		destination,
		"-archivePath",
		archivePath,
		"-derivedDataPath",
		derivedData,
		"-allowProvisioningUpdates",
		...auth,
		...releaseBuildSettings(app, buildNumber, target),
	];
}

/**
 * The arguments of `xcodebuild -exportArchive`. The export options say the destination is `upload`, so Xcode sends the
 * build to App Store Connect itself: it already handles every platform, and uploading through the API is more to build.
 *
 * @param archivePath - The archive.
 * @param optionsPlist - The export options file.
 * @param exportPath - A folder for what the export writes.
 * @param auth - The `-authenticationKey…` arguments.
 */
export function exportArchiveArgs(
	archivePath: string,
	optionsPlist: string,
	exportPath: string,
	auth: readonly string[]
): string[] {
	return [
		"-exportArchive",
		"-archivePath",
		archivePath,
		"-exportOptionsPlist",
		optionsPlist,
		"-exportPath",
		exportPath,
		"-allowProvisioningUpdates",
		...auth,
	];
}

/**
 * Export options for an upload. A preview is usable only in internal TestFlight, never for external testing or the
 * App Store. Preserve the archive's build number so the release can identify exactly that build in App Store Connect.
 *
 * @param target - Whether the archive is for internal TestFlight or an App Store draft.
 * @param developerTeamId - The checked Apple Developer Team ID, if configured.
 */
export function exportOptionsPlist(target: "preview" | "production", developerTeamId?: string): string {
	return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>method</key>
	<string>app-store-connect</string>
	<key>destination</key>
	<string>upload</string>
	<key>signingStyle</key>
	<string>automatic</string>
	<key>manageAppVersionAndBuildNumber</key>
	<false/>
${developerTeamId === undefined ? "" : `\t<key>teamID</key>\n\t<string>${developerTeamId}</string>\n`}${target === "preview" ? "\t<key>testFlightInternalTestingOnly</key>\n\t<true/>\n" : ""}</dict>
</plist>
`;
}

/** Exact resolved release build settings, shared by archive and its version lookup. */
export function releaseBuildSettings(app: AppleApp, buildNumber: string, target: "preview" | "production"): string[] {
	return [
		...Object.entries(target === "preview" ? (app.release?.previewBuildSettings ?? {}) : {}).map(
			([key, value]) => `${key}=${value}`
		),
		`${app.release?.buildNumberSetting ?? "CURRENT_PROJECT_VERSION"}=${buildNumber}`,
		...(app.developerTeamId === undefined
			? []
			: [`DEVELOPMENT_TEAM=${app.developerTeamId}`, "CODE_SIGN_STYLE=Automatic"]),
	];
}

/** The marketing version (`MARKETING_VERSION`) in the JSON `xcodebuild -showBuildSettings -json` prints, or `undefined`. */
export function marketingVersion(json: string, bundleId: string, exact = false): string | undefined {
	let parsed: unknown;
	try {
		parsed = JSON.parse(json);
	} catch {
		return undefined;
	}
	if (!Array.isArray(parsed)) return undefined;
	const settings = (parsed as unknown[])
		.map((entry) =>
			typeof entry === "object" && entry !== null
				? (entry as { buildSettings?: unknown }).buildSettings
				: undefined
		)
		.filter((value): value is Record<string, unknown> => typeof value === "object" && value !== null);
	const matches = settings.filter((value) => value["PRODUCT_BUNDLE_IDENTIFIER"] === bundleId);
	const chosen = exact ? (matches.length === 1 ? matches[0] : undefined) : (matches[0] ?? settings[0]);
	const version = chosen?.["MARKETING_VERSION"];
	return typeof version === "string" && version !== "" ? version : undefined;
}
