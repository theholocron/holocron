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
}

/** The `apple` block of an app is wrong. The message names the field. */
export class AppleConfigError extends Error {
	/** The error's name, `AppleConfigError`. */
	override name = "AppleConfigError";
}

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";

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
	};
}
