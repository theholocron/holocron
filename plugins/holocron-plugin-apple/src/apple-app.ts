import type { NativeApp } from "@theholocron/cli";

/** The platforms an Xcode app can be for. */
export const PLATFORMS = ["ios", "macos", "visionos", "watchos", "tvos"] as const;

/** One of {@link PLATFORMS}. */
export type ApplePlatform = (typeof PLATFORMS)[number];

/** A file a clone may not have, and what to tell a person who is missing it. */
export interface AppleRequirement {
	/** The path, relative to the app's folder. */
	readonly path: string;
	/** What to do about it, printed when the file is missing. */
	readonly hint?: string;
}

/** Optional release settings, validated before running any tool. */
export interface AppleReleaseSettings {
	/** Project-specific alias for CURRENT_PROJECT_VERSION, used only when releasing. */
	readonly buildNumberSetting?: string;
	/** Require the selected ASC preview build number to be an integer when the project cannot use dots. */
	readonly buildNumberFormat?: "integer";
	/** Additional non-signing settings for a preview archive. */
	readonly previewBuildSettings?: Readonly<Record<string, string>>;
	/** App-relative executable and literal arguments, run before preview generation. */
	readonly preArchive?: readonly string[];
	/** App-relative executable and literal arguments; the preview archive path is appended. */
	readonly postArchive?: readonly string[];
	/** Maximum duration of each preview hook, in milliseconds (default five minutes). */
	readonly hookTimeoutMs?: number;
}

/** An app's `apple` block, checked. */
export interface AppleApp {
	/** The app's name, from `apps[].name`. */
	readonly name: string;
	/** The app's folder, absolute. */
	readonly dir: string;
	/** The repository root, absolute. */
	readonly repoRoot: string;
	/** Which platform the app is for. */
	readonly platform: ApplePlatform;
	/** Whether the app is built from a project or a workspace, and its path relative to the app's folder. */
	readonly container: {
		/** `project` for an `.xcodeproj`, `workspace` for an `.xcworkspace`. */
		readonly kind: "project" | "workspace";
		/** The path, relative to the app's folder. */
		readonly path: string;
	};
	/** The scheme to build and test. */
	readonly scheme: string;
	/** The bundle ID the app installs as. */
	readonly bundleId: string;
	/** A command that makes the project (`xcodegen generate`), run before every other command. */
	readonly generate?: readonly string[];
	/** Files that must exist before Xcode starts. */
	readonly requires: readonly AppleRequirement[];
	/** The simulator to build and test for, by name. */
	readonly simulator?: string;
	/** The internal TestFlight group a preview release adds the build to. Needed by `deploy --env preview` only. */
	readonly testflightGroup?: string;
	/** Explicit Apple Developer Team ID for signed archives and export; distinct from the ASC issuer UUID. */
	readonly developerTeamId?: string;
	/** Optional consumer release settings. */
	readonly release?: AppleReleaseSettings;
}

/** The `apple` block of an app is wrong. The message names the field. */
export class AppleConfigError extends Error {
	/** The error's name, `AppleConfigError`. */
	override name = "AppleConfigError";
}

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";

const CUSTOM_BUILD_NUMBER = /^[A-Z][A-Z0-9]*_BUILD_NUMBER$/;
const BUILD_SETTING_KEY = /^[A-Z][A-Z0-9]*_[A-Z0-9_]+$/;
const BUILD_SETTING_VALUE = /^[A-Za-z0-9 ._/-]+$/;
const RESERVED_SETTING =
	/^(?:APPLE_|XCODE_|CODE_SIGN|SIGNING_|DEVELOPMENT_|PROVISIONING_|PRODUCT_|INFOPLIST_|OTHER_|LD_|DYLD_|SWIFT_|GCC_|CLANG_|BUILD_|TARGET_|CONFIGURATION_|SDKROOT$|ARCHS$|CURRENT_PROJECT_VERSION$|MARKETING_VERSION$|TEAM_ID$|AD_HOC_CODE_SIGNING_ALLOWED$)/;
const HOOK_PROGRAM = /^\.\/[A-Za-z0-9_./-]+$/;
const HOOK_ARG = /^[A-Za-z0-9 ._/:=+,-]+$/;

function parseHook(value: unknown, at: string): readonly string[] | undefined {
	if (value === undefined) return undefined;
	const args: unknown[] = Array.isArray(value) ? value : [];
	const program = args[0];
	if (
		typeof program !== "string" ||
		!args.every((arg): arg is string => typeof arg === "string" && HOOK_ARG.test(arg)) ||
		!HOOK_PROGRAM.test(program) ||
		program.split("/").includes("..") ||
		program.endsWith("/")
	) {
		throw new AppleConfigError(`\`${at}\` must be an app-relative executable and literal arguments`);
	}
	return args;
}

function parseRelease(value: unknown, at: string): AppleReleaseSettings | undefined {
	if (value === undefined) return undefined;
	if (!isObject(value)) throw new AppleConfigError(`\`${at}\` must be an object`);
	for (const key of Object.keys(value)) {
		if (
			![
				"buildNumberSetting",
				"buildNumberFormat",
				"previewBuildSettings",
				"preArchive",
				"postArchive",
				"hookTimeoutMs",
			].includes(key)
		) {
			throw new AppleConfigError(`\`${at}\` contains an unsupported field`);
		}
	}
	const alias = value["buildNumberSetting"];
	if (
		alias !== undefined &&
		(typeof alias !== "string" ||
			(alias !== "CURRENT_PROJECT_VERSION" && (!CUSTOM_BUILD_NUMBER.test(alias) || RESERVED_SETTING.test(alias))))
	) {
		throw new AppleConfigError(
			`\`${at}.buildNumberSetting\` must be CURRENT_PROJECT_VERSION or a custom *_BUILD_NUMBER setting`
		);
	}
	const format = value["buildNumberFormat"];
	if (format !== undefined && format !== "integer") {
		throw new AppleConfigError(`\`${at}.buildNumberFormat\` must be integer`);
	}
	const hookTimeoutMs = value["hookTimeoutMs"];
	if (
		hookTimeoutMs !== undefined &&
		(typeof hookTimeoutMs !== "number" ||
			!Number.isInteger(hookTimeoutMs) ||
			hookTimeoutMs < 1 ||
			hookTimeoutMs > 900_000)
	) {
		throw new AppleConfigError(`\`${at}.hookTimeoutMs\` must be an integer between 1 and 900000 milliseconds`);
	}
	const settings = value["previewBuildSettings"];
	let previewBuildSettings: Record<string, string> | undefined;
	if (settings !== undefined) {
		if (!isObject(settings)) throw new AppleConfigError(`\`${at}.previewBuildSettings\` must be an object`);
		const entries = Object.entries(settings);
		for (const [key, entry] of entries) {
			if (
				!BUILD_SETTING_KEY.test(key) ||
				RESERVED_SETTING.test(key) ||
				key === alias ||
				CUSTOM_BUILD_NUMBER.test(key) ||
				typeof entry !== "string" ||
				!BUILD_SETTING_VALUE.test(entry) ||
				entry.trim() !== entry
			) {
				throw new AppleConfigError(
					`\`${at}.previewBuildSettings\` must contain only literal non-signing build settings`
				);
			}
		}
		previewBuildSettings = Object.fromEntries(entries) as Record<string, string>;
	}
	const preArchive = parseHook(value["preArchive"], `${at}.preArchive`);
	const postArchive = parseHook(value["postArchive"], `${at}.postArchive`);
	return {
		...(alias !== undefined ? { buildNumberSetting: alias } : {}),
		...(format !== undefined ? { buildNumberFormat: format } : {}),
		...(previewBuildSettings !== undefined ? { previewBuildSettings } : {}),
		...(preArchive !== undefined ? { preArchive } : {}),
		...(postArchive !== undefined ? { postArchive } : {}),
		...(hookTimeoutMs !== undefined ? { hookTimeoutMs } : {}),
	};
}

/**
 * Checks the `apple` block the CLI passed on unread and returns the app with it typed. The CLI never looks inside the
 * block, so this is the only place that does.
 *
 * @param app - The app as the CLI describes it; `app.options` is the block.
 * @throws {AppleConfigError} Naming the field of the first problem.
 */
export function parseAppleApp(app: NativeApp): AppleApp {
	const at = `apps[${app.name}].apple`;
	const block = app.options;
	if (!PLATFORMS.includes(block["platform"] as ApplePlatform)) {
		throw new AppleConfigError(`\`${at}.platform\` must be one of ${PLATFORMS.join(", ")}`);
	}
	const platform = block["platform"] as ApplePlatform;
	const project = block["project"];
	const workspace = block["workspace"];
	if ((project === undefined) === (workspace === undefined)) {
		throw new AppleConfigError(`\`${at}\` needs exactly one of \`project\` and \`workspace\``);
	}
	const container =
		project !== undefined
			? { kind: "project" as const, value: project }
			: { kind: "workspace" as const, value: workspace };
	if (!text(container.value)) throw new AppleConfigError(`\`${at}.${container.kind}\` must be a path`);
	if (!text(block["scheme"])) throw new AppleConfigError(`\`${at}.scheme\` must be the scheme's name`);
	if (!text(block["bundleId"])) throw new AppleConfigError(`\`${at}.bundleId\` must be the app's bundle ID`);
	const generate = block["generate"];
	if (generate !== undefined && (!Array.isArray(generate) || generate.length === 0 || !generate.every(text))) {
		throw new AppleConfigError(
			`\`${at}.generate\` must be a command as a list of words, such as ["xcodegen", "generate"]`
		);
	}
	const requires = block["requires"] ?? [];
	if (!Array.isArray(requires)) throw new AppleConfigError(`\`${at}.requires\` must be a list of { path, hint }`);
	const checked = requires.map((entry: unknown, index) => {
		if (!isObject(entry) || !text(entry["path"])) {
			throw new AppleConfigError(`\`${at}.requires[${index}].path\` must be a path`);
		}
		if (entry["hint"] !== undefined && !text(entry["hint"])) {
			throw new AppleConfigError(`\`${at}.requires[${index}].hint\` must be text`);
		}
		return { path: entry["path"], ...(entry["hint"] !== undefined ? { hint: entry["hint"] } : {}) };
	});
	const simulator = block["simulator"];
	if (simulator !== undefined && !text(simulator)) {
		throw new AppleConfigError(`\`${at}.simulator\` must be a simulator's name`);
	}
	const testflightGroup = block["testflightGroup"];
	if (testflightGroup !== undefined && !text(testflightGroup)) {
		throw new AppleConfigError(`\`${at}.testflightGroup\` must be the internal TestFlight group's name`);
	}
	const developerTeamId = block["developerTeamId"];
	if (
		developerTeamId !== undefined &&
		(typeof developerTeamId !== "string" ||
			developerTeamId.length !== 10 ||
			!/^[A-Z0-9]{10}$/.test(developerTeamId))
	) {
		throw new AppleConfigError(`\`${at}.developerTeamId\` must be a ten-character Apple Developer Team ID`);
	}
	const release = parseRelease(block["release"], `${at}.release`);
	return {
		name: app.name,
		dir: app.dir,
		repoRoot: app.repoRoot,
		platform,
		container: { kind: container.kind, path: container.value },
		scheme: block["scheme"],
		bundleId: block["bundleId"],
		...(generate !== undefined ? { generate: generate } : {}),
		requires: checked,
		...(simulator !== undefined ? { simulator: simulator } : {}),
		...(testflightGroup !== undefined ? { testflightGroup: testflightGroup } : {}),
		...(developerTeamId !== undefined ? { developerTeamId } : {}),
		...(release !== undefined ? { release } : {}),
	};
}
